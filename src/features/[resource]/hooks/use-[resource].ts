import { useQuery } from "@tanstack/react-query";

import { resourceService } from "../services/[resource].service";
import { resourceKeys } from "./[resource].keys";

import type { GetListParams } from "../types/[resource].types";

export function useResourceList(params?: GetListParams) {
  return useQuery({
    queryKey: resourceKeys.list(params),
    queryFn: () => resourceService.getAll(params),
  });
}

export function useResourceDetail(id: number) {
  return useQuery({
    queryKey: resourceKeys.detail(id),
    queryFn: () => resourceService.getById(id),
    enabled: id > 0,
  });
}
