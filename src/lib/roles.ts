// Platform role from users.role_id, independent of tenant membership.
export function isSuperAdmin(roleId: unknown) {
  return roleId === 1;
}
