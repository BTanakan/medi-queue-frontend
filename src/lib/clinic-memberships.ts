import { backendRequest } from "./backend-me";

type Membership = { tenant_id: number; tenant_name: string; role_id: number };

export async function listClinics() {
  const response = await backendRequest("/tenants");
  if (!response.ok) return null;
  const { tenants }: { tenants: Membership[] } = await response.json();
  // Only Clinic Admin members can read the tenant detail endpoint.
  return tenants
    .filter((t) => t.role_id === 2)
    .map((t) => ({ id: t.tenant_id, name: t.tenant_name }));
}
