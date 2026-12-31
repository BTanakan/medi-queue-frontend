import type { NextRequest } from "next/server";
import { proxyGoApi } from "@/src/lib/api/proxy";

// Paths are relative to BACKEND_API_URL, which already includes /api/v1.
const routes = [
  { pattern: /^me\/profile$/, methods: ["GET", "PATCH"] },
  { pattern: /^users$/, methods: ["GET"] },
  {
    pattern: /^users\/[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\/role$/i,
    methods: ["GET", "POST", "PATCH", "DELETE"],
  },
  { pattern: /^tenants\/[1-9]\d*\/users$/, methods: ["GET", "POST"] },
  {
    pattern: /^tenants\/[1-9]\d*\/users\/[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i,
    methods: ["PATCH"],
  },
];

async function handle(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const endpoint = path.join("/");
  const route = routes.find(({ pattern }) => pattern.test(endpoint));
  if (!route || path.some((part) => !/^[\w-]+$/.test(part))) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }
  if (!route.methods.includes(request.method)) {
    return Response.json(
      { message: "Method not allowed" },
      { status: 405, headers: { Allow: route.methods.join(", ") } },
    );
  }
  return proxyGoApi(request, "/" + endpoint);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
