import { useQuery } from "@tanstack/react-query";
import { resourceService } from "../services/profile.services";
import { ProfileKeys } from "./profile.keys";

export function useProfile() {
  return useQuery({
    queryKey: ProfileKeys.list(),
    queryFn: () => resourceService.getAll(),
  });
}
