import { auth0 } from "./auth0";

export function backendMe() {
  return backendRequest("/me");
}

export async function backendRequest(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  payload?: unknown,
) {
  const baseUrl = process.env.BACKEND_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) throw new Error("BACKEND_API_URL is required");

  const { token } = await auth0.getAccessToken();
  return fetch(`${baseUrl}${path}`, {
    method,
    body: JSON.stringify(payload),
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });
}
