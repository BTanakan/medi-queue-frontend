import { auth0 } from "./src/lib/auth0";

export async function proxy(request: Request) {
  console.log("AUTH0 PROXY:", new URL(request.url).pathname);

  return await auth0.middleware(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};