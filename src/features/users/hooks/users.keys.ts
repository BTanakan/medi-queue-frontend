export const UsersKeys = {
  all: ["[Users]"] as const,

  role: (userId: string) => [...UsersKeys.all, "role", userId] as const,

  lists: () => [...UsersKeys.all, "list"] as const,

  list: (tenantId: number | null) =>
    [...UsersKeys.lists(), { tenantId }] as const,
};
