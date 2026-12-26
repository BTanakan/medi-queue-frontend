import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import { listClinics } from "@/src/lib/clinic-memberships";
import { isSuperAdmin } from "@/src/lib/roles";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await auth0.getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const response = await backendMe();
    const data = await response.json();

    if (
      response.ok &&
      data?.authenticated &&
      !isSuperAdmin(data.user?.role_id)
    ) {
      const memberships = await listClinics().catch(() => null);
      data.canManageClinics =
        memberships === null ? null : memberships.length > 0;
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
