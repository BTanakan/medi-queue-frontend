import { useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorsService } from "../services/doctors.services";
import { doctorsKeys } from "./doctors.keys";

export function useDeleteDoctor(tenant: number, id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => doctorsService.remove(tenant, id),
    onSuccess: () => client.invalidateQueries({ queryKey: doctorsKeys.all(tenant), refetchType: "none" }),
  });
}
