import { auth0 } from "./auth0";

export async function backendMe() {
  const { token } = await auth0.getAccessToken();
  return fetch("http://localhost:8080/api/v1/me", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
}
