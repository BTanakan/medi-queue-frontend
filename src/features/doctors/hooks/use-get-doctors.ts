import { useQuery } from "@tanstack/react-query";
import { doctorsService } from "../services/doctors.services";
import { doctorsKeys } from "./doctors.keys";

export function useDoctorClinics(tenant: string) {
  return useQuery({
    queryKey: doctorsKeys.clinics(tenant),
    queryFn: ({ signal }) => doctorsService.clinics(tenant, signal),
  });
}

export function useGetDoctors(tenant: number, filters: string, enabled: boolean) {
  const specialties = useQuery({
    queryKey: doctorsKeys.specialties,
    queryFn: ({ signal }) => doctorsService.specialties(signal),
  });
  const list = useQuery({
    queryKey: doctorsKeys.list(tenant, filters),
    queryFn: ({ signal }) => doctorsService.list(tenant, filters, signal),
    enabled,
  });
  return { specialties, list };
}
