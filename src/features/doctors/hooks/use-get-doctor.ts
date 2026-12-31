import { useQuery } from "@tanstack/react-query";
import { doctorsService } from "../services/doctors.services";
import { doctorsKeys } from "./doctors.keys";

export function useGetDoctor(tenant: number, id: number, tab: string, search: string, page: number) {
  const key = doctorsKeys.detail(tenant, id);
  const detail = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => doctorsService.detail(tenant, id, signal),
    enabled: id > 0,
  });
  const schedules = useQuery({
    queryKey: [...key, "schedules"],
    queryFn: ({ signal }) => doctorsService.schedules(tenant, id, signal),
    enabled: id > 0 && (tab === "hours" || tab === "week"),
  });
  const holidays = useQuery({
    queryKey: [...key, "holidays"],
    queryFn: ({ signal }) => doctorsService.holidays(tenant, id, signal),
    enabled: id > 0 && tab === "holiday",
  });
  const account = useQuery({
    queryKey: [...key, "account"],
    queryFn: ({ signal }) => doctorsService.account(tenant, id, signal),
    enabled: id > 0 && tab === "account",
  });
  const candidates = useQuery({
    queryKey: [...doctorsKeys.all(tenant), "candidates", search, page],
    queryFn: ({ signal }) => doctorsService.candidates(tenant, search, page, signal),
    enabled: id > 0 && tab === "account",
  });
  return { detail, schedules, holidays, account, candidates };
}
