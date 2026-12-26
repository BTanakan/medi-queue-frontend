import { NextRequest } from "next/server";
import { proxyGoApi } from "../lib/api/proxy";

export async function GET(request: NextRequest) {
  return proxyGoApi(request, "/[resource]");
}

export async function POST(request: NextRequest) {
  return proxyGoApi(request, "/[resource]");
}
