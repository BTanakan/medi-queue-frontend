import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "../auth0";

const GO_API_URL = process.env.GO_API_URL;

export async function proxyGoApi(
  request: NextRequest,
  endpoint: string,
): Promise<NextResponse> {
  try {
    // 1. Validate environment
    if (!GO_API_URL) {
      throw new Error("GO_API_URL is not configured");
    }

    // 2. Get Auth0 Access Token
    const { token } = await auth0.getAccessToken();

    if (!token) {
      return NextResponse.json(
        {
          code: "UNAUTHORIZED",
          message: "Authentication required",
        },
        { status: 401 },
      );
    }

    // 3. Build Go API URL
    const url = new URL(endpoint, GO_API_URL);

    // Forward query parameters
    url.search = request.nextUrl.search;

    // 4. Prepare Headers
    const headers = new Headers();

    headers.set("Authorization", `Bearer ${token}`);
    headers.set("Accept", "application/json");

    const contentType = request.headers.get("content-type");

    if (contentType) {
      headers.set("Content-Type", contentType);
    }

    // 5. Forward Request Body
    const hasBody = !["GET", "HEAD"].includes(request.method);

    const body = hasBody ? await request.arrayBuffer() : undefined;

    // 6. Send Request to Go Backend
    const response = await fetch(url, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });

    // 7. Forward Response
    const responseHeaders = new Headers();

    const responseContentType = response.headers.get("content-type");

    if (responseContentType) {
      responseHeaders.set("Content-Type", responseContentType);
    }

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("[Go API Proxy Error]", error);

    // 8. Handle Errors
    return NextResponse.json(
      {
        code: "API_PROXY_ERROR",
        message: "Unable to process API request",
      },
      { status: 502 },
    );
  }
}
