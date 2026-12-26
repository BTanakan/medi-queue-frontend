export const UsersKeys = {
  all: ["[Users]"] as const,

  lists: () => [...UsersKeys.all, "list"] as const,

  list: (tenantId: number | null) =>
    [...UsersKeys.lists(), { tenantId }] as const,
};
