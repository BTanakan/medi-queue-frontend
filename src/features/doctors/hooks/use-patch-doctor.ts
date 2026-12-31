import { useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorsService } from "../services/doctors.services";
import { doctorsKeys } from "./doctors.keys";
import type { DoctorInput } from "../types/doctors.types";

export function usePatchDoctor(tenant: number, id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ body, hours }: { body: DoctorInput; hours: boolean }) =>
      doctorsService.update(tenant, id, body, hours),
    onSuccess: () => client.invalidateQueries({ queryKey: doctorsKeys.all(tenant), refetchType: "none" }),
  });
}
