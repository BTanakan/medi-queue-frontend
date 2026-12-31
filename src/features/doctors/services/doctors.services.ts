import { apiRequest, ApiError } from "@/src/lib/api/fetcher";
import type {
  Account, Clinic, Doctor, DoctorInput, Item, Member, Page, Schedule, Specialty,
} from "../types/doctors.types";

const base = (tenant: number) => `/tenants/${tenant}/doctors`;

function unwrap<T>(value: T | { data: T }): T {
  return value && typeof value === "object" && "data" in value ? value.data : value as T;
}

async function get<T>(path: string, signal?: AbortSignal) {
  return unwrap(await apiRequest<T | { data: T }>(path, { signal }));
}

export const doctorsService = {
  clinics: (tenant: string, signal: AbortSignal) =>
    apiRequest<Clinic[]>("/doctor-clinics?tenant_id=" + encodeURIComponent(tenant), { signal }),

  async specialties(signal: AbortSignal) {
    const value = await get<Specialty[] | { specialties: Specialty[] }>("/specialties", signal);
    return Array.isArray(value) ? value : value.specialties;
  },

  list: (tenant: number, filters: string, signal: AbortSignal) =>
    apiRequest<Page<Doctor>>(base(tenant) + "?" + filters, { signal }),

  detail: (tenant: number, id: number, signal: AbortSignal) =>
    get<Doctor>(base(tenant) + "/" + id, signal),

  async schedules(tenant: number, id: number, signal: AbortSignal) {
    const value = await get<Schedule[] | { schedules: Schedule[] }>(
      `${base(tenant)}/${id}/schedules`, signal,
    );
    return Array.isArray(value) ? value : value.schedules;
  },

  async holidays(tenant: number, id: number, signal: AbortSignal) {
    const value = await get<Item[] | { holidays: Item[] }>(
      `${base(tenant)}/${id}/holidays`, signal,
    );
    return Array.isArray(value) ? value : value.holidays;
  },

  async account(tenant: number, id: number, signal: AbortSignal) {
    try {
      return await get<Account | null>(`${base(tenant)}/${id}/account`, signal);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  candidates(tenant: number, search: string, page: number, signal?: AbortSignal, limit = 10) {
    const params = new URLSearchParams({ search, page: String(page), limit: String(limit) });
    return apiRequest<Page<Member>>(`${base(tenant)}/account-candidates?${params}`, { signal });
  },

  async create(tenant: number, body: DoctorInput, link: boolean) {
    const result = await apiRequest<Doctor | { data: Doctor }>(base(tenant), { method: "POST", body });
    if (!link) return;
    const created = unwrap(result);
    if (!Number.isSafeInteger(created?.id) || created.id < 1 || created.tenant_id !== tenant)
      return { createdId: null, error: "เพิ่มแพทย์แล้ว แต่ไม่พบรหัสแพทย์ กรุณาตรวจสอบจากรายชื่อแพทย์" };
    const error = await changeDoctorAccount(tenant, created.id, "POST", String(body.email));
    return { createdId: created.id, error };
  },

  update(tenant: number, id: number, body: DoctorInput, hours: boolean) {
    const path = `${base(tenant)}/${id}` + (hours ? "/schedules" : "");
    return apiRequest<void>(path, { method: hours ? "PUT" : "PATCH", body });
  },

  async remove(tenant: number, id: number) {
    try {
      await apiRequest<void>(`${base(tenant)}/${id}`, { method: "DELETE" });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) throw new Error("ลบแพทย์ไม่ได้ เนื่องจากยังมีนัดหมายที่ไม่สิ้นสุด");
        if (error.status === 404) throw new Error("ไม่พบแพทย์ในคลินิกนี้");
        if (error.status === 403) throw new Error("ไม่มีสิทธิ์ลบแพทย์ในคลินิกนี้");
      }
      throw new Error("ยังยืนยันการลบไม่ได้ กรุณาตรวจสอบรายชื่อแพทย์ก่อนลองใหม่");
    }
  },
};

export async function canLinkDoctorEmail(tenant: number, email: string) {
  for (let page = 1; ; page++) {
    const { data, pagination } = await doctorsService.candidates(tenant, email, page, undefined, 100);
    if (!Number.isSafeInteger(pagination?.total_pages)) return null;
    if (data?.some(m => m.email?.toLowerCase() === email.toLowerCase())) return true;
    if (page >= pagination.total_pages) return false;
  }
}

export function saveError(error: unknown) {
  if (!(error instanceof ApiError)) return "ยังยืนยันการบันทึกไม่ได้ กรุณาตรวจสอบรายการก่อนลองใหม่";
  if (error.status === 409) {
    switch (error.message) {
      case "Duplicate doctor code, license or specialty":
        return "พบข้อมูลซ้ำในคลินิกนี้ กรุณาตรวจสอบรหัสแพทย์ เลขใบประกอบวิชาชีพ และความเชี่ยวชาญ";
      case "Overlapping shifts":
        return "ช่วงเวลาตรวจทับซ้อนกัน";
      case "Overlapping breaks":
        return "ช่วงเวลาพักทับซ้อนกัน";
      case "Schedule conflicts with an existing appointment":
        return "ตารางตรวจขัดกับนัดหมายที่มีอยู่";
      default:
        return "ข้อมูลขัดแย้งกับรายการที่มีอยู่ กรุณาโหลดข้อมูลใหม่";
    }
  }
  return error.message.slice(0, 160);
}

export async function changeDoctorAccount(
  tenant: number, id: number, method: "POST" | "PATCH" | "DELETE", email?: string,
) {
  try {
    await apiRequest<void>(`${base(tenant)}/${id}/account`, {
      method, body: method === "DELETE" ? undefined : { email },
    });
    return "";
  } catch (response) {
    if (!(response instanceof ApiError)) return "ยังยืนยันผลไม่ได้ กรุณาโหลดข้อมูลใหม่ก่อนลองอีกครั้ง";
    if (response.status === 409) return "บัญชีถูกเชื่อมแล้วหรืออีเมลซ้ำ กรุณาโหลดข้อมูลใหม่";
    if (response.status === 404) return "ไม่พบแพทย์หรือบัญชีในคลินิกนี้ กรุณาโหลดข้อมูลใหม่";
    if (response.status === 403) return "ไม่มีสิทธิ์จัดการบัญชีแพทย์ในคลินิกนี้";
    return "บันทึกบัญชีไม่สำเร็จ กรุณาตรวจสอบข้อมูล";
  }
}

export async function calendarRequest(
  tenant: number, doctor: number, path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE", body?: DoctorInput,
) {
  try {
    const data = unwrap(await apiRequest<Item | { data: Item }>(
      `${base(tenant)}/${doctor}/${path}`, { method, body },
    ));
    return { data };
  } catch (response) {
    if (!(response instanceof ApiError)) return { error: "ตรวจสอบผลไม่ได้ กรุณาโหลดข้อมูลใหม่ก่อนลองอีกครั้ง" };
    const errors: Record<number, string> = {
      400: "กรุณาตรวจสอบช่วงเวลา เวลาเปิดคลินิก และเวลาพัก",
      403: "ไม่มีสิทธิ์จัดการรายการนี้",
      404: "ไม่พบรายการนี้แล้ว กรุณาโหลดข้อมูลใหม่",
      409: "ช่วงเวลาทับซ้อนหรือมีนัดหมายที่ได้รับผลกระทบ",
    };
    return { error: errors[response.status] ?? "ดำเนินการไม่สำเร็จ กรุณาลองใหม่" };
  }
}
