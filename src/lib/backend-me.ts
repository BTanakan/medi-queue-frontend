import { auth0 } from "./auth0";

export function backendMe() {
  return backendRequest("/me");
}

export async function backendRequest(
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  payload?: unknown,
) {
  const { token } = await auth0.getAccessToken();
  return fetch(`http://localhost:8080/api/v1${path}`, {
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
