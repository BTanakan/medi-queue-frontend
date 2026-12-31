import { useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorsService } from "../services/doctors.services";
import { doctorsKeys } from "./doctors.keys";
import type { DoctorInput } from "../types/doctors.types";

export function useCreateDoctor(tenant: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ body, link }: { body: DoctorInput; link: boolean }) =>
      doctorsService.create(tenant, body, link),
    onSuccess: () => client.invalidateQueries({ queryKey: doctorsKeys.all(tenant), refetchType: "none" }),
  });
}
