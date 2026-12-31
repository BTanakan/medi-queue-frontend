import { backendMe, backendRequest } from "./backend-me";
import { accountAccess } from "./roles";

export async function managementClinics(subject: string) {
  const response = await backendMe();
  if (!response.ok) return null;
  const profile = await response.json();
  if (profile?.authenticated !== true || profile.sub !== subject) return false;
  const { doctorClinics: clinics } = accountAccess(profile);
  return clinics.length ? clinics : false;
}

type Tenant = {
  id: number;
  tenant_name: string;
};

export async function listClinics() {
  const response = await backendRequest("/tenants");
  if (!response.ok) return null;
  const { tenants }: { tenants: Tenant[] } = await response.json();
  if (!Array.isArray(tenants) || tenants.some((t) =>
    !Number.isSafeInteger(t.id) || t.id <= 0 || typeof t.tenant_name !== "string"
  )) return null;
  return tenants.map((t) => ({ id: t.id, name: t.tenant_name }));
}
