import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { prepareDoctorRequest } from "./doctors";
import { auth0 } from "../auth0";
import { backendRequest } from "../backend-me";
import { UserRoleRequestSchema } from "@/src/features/users/types/users.types";

export async function proxyGoApi(
  request: NextRequest,
  endpoint: string,
  doctorRoute = false,
): Promise<Response> {
  try {
    const session = await auth0.getSession();
    if (!session?.user) {
      return NextResponse.json(
        {
          code: "UNAUTHORIZED",
          message: "Authentication required",
        },
        { status: 401 },
      );
    }

    const method = request.method;
    if (method !== "GET" && method !== "POST" && method !== "PUT" &&
        method !== "PATCH" && method !== "DELETE") {
      return NextResponse.json({ message: "Method not allowed" }, { status: 405 });
    }
    let body: unknown;
    if (method !== "GET" && (method !== "DELETE" || request.body)) {
      const type = request.headers.get("content-type")?.split(";")[0].trim();
      if (type !== "application/json") {
        return NextResponse.json({ message: "Expected JSON" }, { status: 415 });
      }
      try {
        body = await request.json();
      } catch {
        return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
      }
      if (
        (method === "POST" || method === "PATCH") &&
        endpoint.toLowerCase().endsWith("/role") &&
        !UserRoleRequestSchema.safeParse(body).success
      ) {
        return NextResponse.json({ message: "Invalid platform role" }, { status: 400 });
      }
    }

    if (doctorRoute) {
      const prepared = await prepareDoctorRequest(
        session.user.sub, endpoint, method, request.nextUrl.searchParams, body,
      );
      if (prepared instanceof Response) return prepared;
      body = prepared.body;
    }
    const response = await backendRequest(
      endpoint + request.nextUrl.search,
      method,
      body,
      AbortSignal.timeout(15_000),
    );
    const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });

    const responseContentType = response.headers.get("content-type");

    if (responseContentType) {
      responseHeaders.set("Content-Type", responseContentType);
    }

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        code: "API_PROXY_ERROR",
        message: "Unable to process API request",
      },
      { status: 502 },
    );
  }
}
