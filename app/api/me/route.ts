import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import { accountAccess } from "@/src/lib/roles";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await auth0.getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const response = await backendMe();
    const data = await response.json();

    if (response.ok && data?.authenticated === true) {
      if (data.sub !== session.user.sub) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const access = accountAccess(data);
      data.canManageClinics = access.canManage;
      data.canManageDoctors = access.canManageDoctors;
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
