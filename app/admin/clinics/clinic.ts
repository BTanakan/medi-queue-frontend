export const days = [
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
  "อาทิตย์",
];

export function newClinic() {
  return {
    id: 0,
    code: "",
    license: "",
    description: "",
    logo: "",
    subdistrict: "",
    district: "",
    province: "",
    postalCode: "",
    latitude: "",
    longitude: "",
    active: true,
    timezone: "Asia/Bangkok",
    name: "",
    phone: "",
    email: "",
    address: "",
    type: "",
    note: "",
    hours: days.map((_, index) => ({
      open: index < 5,
      start: "09:00",
      end: "17:00",
    })),
  };
}

export type Clinic = ReturnType<typeof newClinic>;

export type Summary = Pick<Clinic, "id" | "name">;

const optional = (value: string) => value.trim() || null;

export function tenantPayload(c: Clinic) {
  return {
    tenant_name: c.name.trim(),
    clinic_code: optional(c.code),
    clinic_type: optional(c.type),
    license_number: optional(c.license),
    description: optional(c.description),
    phone_number: optional(c.phone),
    email: optional(c.email),
    logo_url: optional(c.logo),
    address: {
      address_line: optional(c.address),
      subdistrict: optional(c.subdistrict),
      district: optional(c.district),
      province: optional(c.province),
      postal_code: optional(c.postalCode),
      latitude: c.latitude === "" ? null : Number(c.latitude),
      longitude: c.longitude === "" ? null : Number(c.longitude),
    },
    timezone: c.timezone,
    is_active: c.active,
    note: optional(c.note),
    opening_hours: c.hours.map((hour, index) => ({
      day_of_week: index + 1,
      open_time: hour.open ? hour.start : null,
      close_time: hour.open ? hour.end : null,
      is_open: hour.open,
    })),
  };
}

// PATCH merges address fields and upserts only the supplied days.
export function clinicPatch(original: Clinic, draft: Clinic) {
  const before = tenantPayload(original);
  const after = tenantPayload(draft);
  const changes: Record<string, unknown> = {};
  for (const key of [
    "tenant_name",
    "description",
    "phone_number",
    "email",
    "logo_url",
    "note",
    "is_active",
  ] as const) {
    if (after[key] !== before[key]) changes[key] = after[key];
  }
  const address = Object.entries(after.address).filter(
    ([key, value]) =>
      value !== before.address[key as keyof typeof before.address],
  );
  if (address.length) changes.address = Object.fromEntries(address);
  const hours = after.opening_hours.filter(
    (day, i) => JSON.stringify(day) !== JSON.stringify(before.opening_hours[i]),
  );
  if (hours.length) changes.opening_hours = hours;
  return changes;
}

export function fromTenant(
  t: ReturnType<typeof tenantPayload> & { id: number },
): Clinic {
  if (
    !Number.isSafeInteger(t.id) ||
    t.id <= 0 ||
    !t.tenant_name ||
    !Array.isArray(t.opening_hours)
  ) {
    throw new Error("Invalid tenant response");
  }
  const a = t.address;
  return {
    id: t.id,
    name: t.tenant_name,
    code: t.clinic_code ?? "",
    type: t.clinic_type ?? "",
    license: t.license_number ?? "",
    description: t.description ?? "",
    phone: t.phone_number ?? "",
    email: t.email ?? "",
    logo: t.logo_url ?? "",
    address: a?.address_line ?? "",
    subdistrict: a?.subdistrict ?? "",
    district: a?.district ?? "",
    province: a?.province ?? "",
    postalCode: a?.postal_code ?? "",
    latitude: a?.latitude?.toString() ?? "",
    longitude: a?.longitude?.toString() ?? "",
    active: t.is_active,
    timezone: t.timezone,
    note: t.note ?? "",
    hours: days.map((_, i) => {
      const h = t.opening_hours.find((row) => row.day_of_week === i + 1);
      return {
        open: h?.is_open ?? false,
        start: h?.open_time ?? "09:00",
        end: h?.close_time ?? "17:00",
      };
    }),
  };
}

export function validateClinic(draft: Clinic, clinics: Summary[]) {
  if (!draft.name.trim()) return "กรุณาระบุชื่อคลินิก";
  if (
    clinics.some(
      (c) =>
        c.id !== draft.id &&
        c.name.toLowerCase() === draft.name.trim().toLowerCase(),
    )
  )
    return "มีชื่อคลินิกนี้แล้ว กรุณาใช้ชื่ออื่น";
  const index = draft.hours.findIndex(
    (h) => h.open && (!h.start || !h.end || h.start >= h.end),
  );
  if (index !== -1) return `วัน${days[index]} กรุณากำหนดเวลาปิดให้หลังเวลาเปิด`;
  return "";
}
