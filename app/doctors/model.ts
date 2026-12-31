export type Interval = { start_time: string; end_time: string };
export type Shift = Interval & {
  day_of_week: number;
  slot_duration: number;
  is_active: boolean;
  breaks: (Interval & { reason: string })[];
};
export type Specialty = {
  id: number;
  name_th: string;
  name_en?: string | null;
  is_primary?: boolean;
};
export type Doctor = {
  id: number;
  tenant_id: number;
  doctor_code: string;
  title: string | null;
  first_name: string;
  last_name: string;
  nickname?: string | null;
  phone_number?: string;
  email?: string;
  profile_image_url?: string | null;
  bio?: string | null;
  license_number?: string;
  consultation_fee: number | null;
  is_active: boolean;
  is_account_linked: boolean;
  is_owner?: boolean;
  specialties: Specialty[];
  schedules?: Shift[];
};
export const days = [
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
  "อาทิตย์",
];
export const mobilePattern = /^0[689][0-9]{8}$/;
export const mobileHint = "กรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";

export const fields = [
  ["doctor_code", "รหัสแพทย์"],
  ["license_number", "เลขใบประกอบวิชาชีพ"],
  ["title", "คำนำหน้า"],
  ["first_name", "ชื่อ"],
  ["last_name", "นามสกุล"],
  ["nickname", "ชื่อเล่น"],
  ["phone_number", "โทรศัพท์"],
  ["email", "อีเมล"],
  ["profile_image_url", "URL รูปโปรไฟล์"],
  ["consultation_fee", "ค่าตรวจ (บาท)"],
  ["bio", "ประวัติแพทย์"],
] as const;

function overlaps(interval: Interval, others: Interval[]) {
  return others.some(
    (x) => x.start_time < interval.end_time && x.end_time > interval.start_time,
  );
}
export function validateHours(shifts: Shift[]) {
  for (const [i, s] of shifts.entries()) {
    const day = "วัน" + days[s.day_of_week - 1];
    if (
      !s.start_time ||
      !s.end_time ||
      s.start_time >= s.end_time ||
      !Number.isInteger(s.slot_duration) ||
      s.slot_duration < 1
    )
      return day + " กรุณาตรวจเวลาและระยะเวลาต่อคิว";
    if (
      s.is_active &&
      overlaps(
        s,
        shifts
          .slice(0, i)
          .filter((x) => x.day_of_week === s.day_of_week && x.is_active),
      )
    )
      return day + " มีช่วงตรวจซ้อนกัน";
    for (const [j, b] of s.breaks.entries()) {
      if (
        !b.start_time ||
        !b.end_time ||
        b.start_time >= b.end_time ||
        b.start_time < s.start_time ||
        b.end_time > s.end_time ||
        overlaps(b, s.breaks.slice(0, j))
      )
        return day + " เวลาพักต้องอยู่ในช่วงตรวจและไม่ซ้อนกัน";
    }
  }
  return "";
}

// Resolve a wall clock value in the clinic's IANA time zone, independent of the browser zone.
export function clinicInstant(local: string, zone: string) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const wall = Date.parse(local + ":00Z");
  let ms = wall;
  for (let i = 0; i < 4; i++) {
    const shown = fmt.format(ms).replace(" ", "T");
    if (shown === local) {
      const offset = (wall - ms) / 60000;
      const digits = (n: number) => String(n).padStart(2, "0");
      return (
        local +
        ":00" +
        (offset < 0 ? "-" : "+") +
        digits(Math.floor(Math.abs(offset) / 60)) +
        ":" +
        digits(Math.abs(offset) % 60)
      );
    }
    ms += wall - Date.parse(shown + ":00Z");
  }
  throw new Error("เวลานี้ไม่มีในเขตเวลาของคลินิก");
}

export function holidayPayload(data: FormData, zone: string) {
  const full = data.has("full");
  const start = String(data.get("start")),
    end = String(data.get("end"));
  const next = new Date(end + "T00:00Z");
  const start_at = clinicInstant(full ? start + "T00:00" : start, zone);
  const end_at = clinicInstant(
    full
      ? new Date(next.getTime() + 86400000).toISOString().slice(0, 10) +
          "T00:00"
      : end,
    zone,
  );
  if (Date.parse(start_at) >= Date.parse(end_at))
    throw new Error("วันเวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม");
  return {
    start_at,
    end_at,
    holiday_type: String(data.get("holiday_type")),
    reason: String(data.get("reason") ?? "").trim(),
  };
}
