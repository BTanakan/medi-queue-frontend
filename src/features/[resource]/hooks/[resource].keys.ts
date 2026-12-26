export const resourceKeys = {
  all: ["[resource]"] as const,

  lists: () => [...resourceKeys.all, "list"] as const,

  list: (params?: object) => [...resourceKeys.lists(), params] as const,

  details: () => [...resourceKeys.all, "detail"] as const,

  detail: (id: number) => [...resourceKeys.details(), id] as const,
};
