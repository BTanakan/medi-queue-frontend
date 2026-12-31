type Membership = {
  tenant_id: number;
  tenant_name: string;
  timezone?: string;
  role_id: number;
  is_active: boolean;
};

export function accountAccess(profile: {
  user?: { role_id?: unknown } | null;
  tenants?: Membership[] | null;
}) {
  const superAdmin = isSuperAdmin(profile.user?.role_id);
  const active: Membership[] = profile.user && Array.isArray(profile.tenants)
    ? profile.tenants.filter((t) =>
        t?.is_active === true && Number.isSafeInteger(t.tenant_id) &&
        t.tenant_id > 0 && typeof t.tenant_name === "string" &&
        !isSuperAdmin(t.role_id) && thaiRoles.has(t.role_id))
    : [];
  const clinics = active
    .filter((t) => t.role_id === 2)
    .map((t) => ({ id: t.tenant_id, name: t.tenant_name }));
  const doctorClinics = active
    .filter((t) => [2, 3, 4].includes(t.role_id))
    .map((t) => ({ id: t.tenant_id, name: t.tenant_name, role: t.role_id, timezone: t.timezone }));
  const roles = new Set(active.map((t) => thaiRoleName(t.role_id)));
  return {
    superAdmin,
    clinics,
    role: superAdmin ? thaiRoleName(1) : [...roles].join(", ") || undefined,
    canManage: superAdmin || clinics.length > 0,
    doctorClinics,
    canManageDoctors: doctorClinics.length > 0,
  };
}

const thaiRoles = new Map([
  [1, "ผู้ดูแลระบบหลัก"],
  [2, "ผู้ดูแลคลินิก"],
  [3, "พนักงาน"],
  [4, "แพทย์"],
  [5, "ผู้ป่วย"],
]);

export const assignablePlatformRoles = Array.from(thaiRoles.keys()).filter(
  (id) => !isSuperAdmin(id),
);

export function thaiRoleName(roleId: unknown) {
  return typeof roleId === "number" ? thaiRoles.get(roleId) : undefined;
}

// Platform role from users.role_id, independent of tenant membership.
export function isSuperAdmin(roleId: unknown) {
  return roleId === 1;
}
