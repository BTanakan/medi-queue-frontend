import { useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceService } from "../services/users.services";
import type { UpdateUserRequest } from "../types/users.types";
import { UsersKeys } from "./users.keys";

export function usePatchUser(tenantId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserRequest;
    }) => resourceService.update(tenantId, userId, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: UsersKeys.list(tenantId) }),
  });
}
