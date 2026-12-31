export function userRoleId(user?: { role?: unknown; role_id?: unknown } | null) {
  return user?.role ?? user?.role_id;
}

export function platformRoleId(user?: {
  platform_role_id?: unknown;
  role_id?: unknown;
  role?: unknown;
} | null) {
  return user?.platform_role_id ?? user?.role_id ?? user?.role;
}

const managementRoleIds = new Set([1, 2]);

export function canAccessManagement(roleId: unknown) {
  return typeof roleId === "number" && managementRoleIds.has(roleId);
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
