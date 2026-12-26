import { backendMe, backendRequest } from "./backend-me";
import { canAccessManagement } from "./roles";

export async function managementClinics(subject: string) {
  const response = await backendMe();
  if (!response.ok) return null;
  const profile = await response.json();
  if (
    profile?.authenticated !== true ||
    profile.sub !== subject ||
    !canAccessManagement(profile.user?.role_id)
  ) return false;
  if (!profile.user?.id) return null;
  return listClinics(profile.user.id);
}

type Tenant = {
  id: number;
  tenant_name: string;
  clinic_admins: { id: string }[];
};

export async function listClinics(adminId?: string) {
  const response = await backendRequest("/tenants");
  if (!response.ok) return null;
  const { tenants }: { tenants: Tenant[] } = await response.json();
  if (!Array.isArray(tenants) || tenants.some((t) =>
    !Number.isSafeInteger(t.id) || t.id <= 0 || typeof t.tenant_name !== "string"
  )) return null;
  // Doctor management also requires a clinic admin membership.
  return tenants
    .filter((t) => adminId === undefined || t.clinic_admins?.some((a) => a.id === adminId))
    .map((t) => ({ id: t.id, name: t.tenant_name }));
}
