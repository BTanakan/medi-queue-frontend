import { useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceService } from "../services/users.services";
import type { CreateUserRequest } from "../types/users.types";
import { UsersKeys } from "./users.keys";

export function usePostUser(tenantId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateUserRequest) =>
      resourceService.create(tenantId, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: UsersKeys.list(tenantId) }),
  });
}
