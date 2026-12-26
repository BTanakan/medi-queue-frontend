export const ProfileKeys = {
  all: ["[Profile]"] as const,

  lists: () => [...ProfileKeys.all, "list"] as const,

  list: (params?: object) => [...ProfileKeys.lists(), params] as const,

  details: () => [...ProfileKeys.all, "detail"] as const,

  detail: (id: number) => [...ProfileKeys.details(), id] as const,
};
