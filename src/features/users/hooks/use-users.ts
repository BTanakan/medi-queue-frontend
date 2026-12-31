import { useQuery } from "@tanstack/react-query";
import { resourceService } from "../services/users.services";
import { UsersKeys } from "./users.keys";

// null selects the platform directory. Zero means no clinic is selected yet.
export function useUsers(tenantId: number | null, email?: string) {
  return useQuery({
    queryKey: email ? [...UsersKeys.list(tenantId), email] : UsersKeys.list(tenantId),
    queryFn: ({ signal }) => resourceService.getAll(tenantId, signal, email),
    enabled: tenantId === null || tenantId > 0,
    retry: false,
  });
}
