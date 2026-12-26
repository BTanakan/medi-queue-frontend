import { useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceService } from "../services/profile.services";
import type { UpdateUserRequest, User } from "../types/profile.types";
import { ProfileKeys } from "./profile.keys";

export function usePatchProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateUserRequest) => resourceService.update(payload),

    onSuccess: (_, payload) => {
      queryClient.setQueryData<User>(ProfileKeys.list(), (old) =>
        old ? { ...old, ...payload } : old,
      );
      return queryClient.invalidateQueries({
        queryKey: ProfileKeys.all,
      });
    },
  });
}
