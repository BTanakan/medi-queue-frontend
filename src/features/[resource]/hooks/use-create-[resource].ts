import { useMutation, useQueryClient } from "@tanstack/react-query";

import { resourceService } from "../services/[resource].service";
import { resourceKeys } from "./[resource].keys";

import type { CreateRequest } from "../types/[resource].types";

export function useCreateResource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRequest) => resourceService.create(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: resourceKeys.all,
      });
    },
  });
}
