export function userRoleId(user?: { role?: unknown; role_id?: unknown } | null) {
  return user?.role ?? user?.role_id;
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

export function thaiRoleName(roleId: unknown) {
  return typeof roleId === "number" ? thaiRoles.get(roleId) : undefined;
}

// Platform role from users.role_id, independent of tenant membership.
export function isSuperAdmin(roleId: unknown) {
  return roleId === 1;
}
