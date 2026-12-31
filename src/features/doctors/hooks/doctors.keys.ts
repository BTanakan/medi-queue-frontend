export const doctorsKeys = {
  clinics: (tenant: string) => ["doctor-clinics", tenant] as const,
  specialties: ["doctor-specialties"] as const,
  all: (tenant: number) => ["doctors", tenant] as const,
  list: (tenant: number, filters: string) => [...doctorsKeys.all(tenant), "list", filters] as const,
  detail: (tenant: number, id: number) => [...doctorsKeys.all(tenant), "detail", id] as const,
};
