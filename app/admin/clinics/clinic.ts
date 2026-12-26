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
    id: "",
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

export function readClinics(key: string): Clinic[] {
  const data = JSON.parse(sessionStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (item: Clinic) =>
        item &&
        Object.keys(newClinic()).every(
          (field) =>
            field === "hours" ||
            typeof item[field as keyof Clinic] === "string",
        ) &&
        item.id &&
        Array.isArray(item.hours) &&
        item.hours.length === days.length &&
        item.hours.every(
          (h) =>
            h &&
            typeof h.open === "boolean" &&
            typeof h.start === "string" &&
            typeof h.end === "string",
        ),
    )
  )
    throw new Error("Invalid clinic data");
  return data;
}

export function validateClinic(draft: Clinic, clinics: Clinic[]) {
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
