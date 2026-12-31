"use server";
import { auth0 } from "@/src/lib/auth0";
import { z } from "zod";
import { backendRequest } from "@/src/lib/backend-me";
import { managementClinics } from "@/src/lib/clinic-memberships";
import { fields, mobileHint, mobilePattern, validateHours, type Shift } from "./model";

async function checkAccess(tenant: number, id: number, allowOwner = false) {
  if (
    !Number.isSafeInteger(tenant) ||
    tenant < 1 ||
    !Number.isSafeInteger(id) ||
    id < 0
  )
    return "รหัสคลินิกหรือแพทย์ไม่ถูกต้อง";
  const session = await auth0.getSession();
  if (!session?.user?.sub) return "กรุณาเข้าสู่ระบบใหม่";
  const clinics = await managementClinics(session.user.sub);
  if (clinics === false) return "ไม่มีสิทธิ์จัดการแพทย์";
  if (!clinics) return "ตรวจสอบสิทธิ์คลินิกไม่สำเร็จ";
  const clinic = clinics.find((c) => c.id === tenant);
  if (clinic?.role === 2) return;
  if (allowOwner && clinic?.role === 4 && id > 0) {
    const response = await backendRequest(`/tenants/${tenant}/doctors/${id}`);
    const record = response.ok ? await response.json() : null;
    if (record?.id === id && record.tenant_id === tenant && record.is_owner === true) return;
  }
  if (clinic) return "ไม่มีสิทธิ์แก้ไขข้อมูลแพทย์คนนี้";
  return "ไม่มีสิทธิ์จัดการคลินิกนี้";
}

export async function calendarRequest(
  tenant: number,
  doctor: number,
  path: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: Record<string, unknown>,
) {
  try {
    const match = typeof path === "string" &&
      /^(schedules(?:\/[1-9]\d*\/breaks)?|holidays)(?:\/([1-9]\d*))?$/.exec(path);
    if (!doctor || !match || !["GET", "POST", "PATCH", "DELETE"].includes(method) ||
        (method !== "GET" && Boolean(match[2]) !== (method !== "POST")))
      return { error: "รายการไม่ถูกต้อง" };
    const error = await checkAccess(tenant, doctor, true);
    if (error) return { error };
    const response = await backendRequest(
      `/tenants/${tenant}/doctors/${doctor}/${path}`,
      method,
      method === "POST" || method === "PATCH" ? body : undefined,
    );
    if (response.ok)
      return { data: method === "GET" ? await response.json() : null };
    const errors: Record<number, string> = {
      400: "กรุณาตรวจสอบช่วงเวลา เวลาเปิดคลินิก และเวลาพัก",
      403: "ไม่มีสิทธิ์จัดการรายการนี้",
      404: "ไม่พบรายการนี้แล้ว กรุณาโหลดข้อมูลใหม่",
      409: "ช่วงเวลาทับซ้อนหรือมีนัดหมายที่ได้รับผลกระทบ",
    };
    return { error: errors[response.status] ?? "ดำเนินการไม่สำเร็จ กรุณาลองใหม่" };
  } catch {
    return { error: "ตรวจสอบผลไม่ได้ กรุณาโหลดข้อมูลใหม่ก่อนลองอีกครั้ง" };
  }
}

export async function changeDoctorAccount(
  tenant: number,
  id: number,
  method: "POST" | "PATCH" | "DELETE",
  email?: string,
) {
  try {
    if (!id || !["POST", "PATCH", "DELETE"].includes(method))
      return "ข้อมูลคำขอไม่ถูกต้อง";
    const error = await checkAccess(tenant, id);
    if (error) return error;
    const address = z.string().trim().pipe(z.email()).safeParse(email);
    if (method !== "DELETE" && !address.success) return "กรุณาเลือกอีเมลสมาชิก";
    const response = await backendRequest(
      `/tenants/${tenant}/doctors/${id}/account`,
      method,
      method === "DELETE" ? undefined : { email: address.data },
    );
    if (response.ok) return "";
    if (response.status === 409) return "บัญชีถูกเชื่อมแล้วหรืออีเมลซ้ำ กรุณาโหลดข้อมูลใหม่";
    if (response.status === 404) return "ไม่พบแพทย์หรือบัญชีในคลินิกนี้ กรุณาโหลดข้อมูลใหม่";
    if (response.status === 403) return "ไม่มีสิทธิ์จัดการบัญชีแพทย์ในคลินิกนี้";
    return "บันทึกบัญชีไม่สำเร็จ กรุณาตรวจสอบข้อมูล";
  } catch {
    return "ยังยืนยันผลไม่ได้ กรุณาโหลดข้อมูลใหม่ก่อนลองอีกครั้ง";
  }
}

export async function deleteDoctor(tenant: number, id: number) {
  try {
    if (!id) return "รหัสแพทย์ไม่ถูกต้อง";
    const error = await checkAccess(tenant, id);
    if (error) return error;
    const response = await backendRequest(
      `/tenants/${tenant}/doctors/${id}`,
      "DELETE",
    );
    if (response.ok) return "";
    if (response.status === 409)
      return "ลบแพทย์ไม่ได้ เนื่องจากยังมีนัดหมายที่ไม่สิ้นสุด";
    if (response.status === 404) return "ไม่พบแพทย์ในคลินิกนี้";
    if (response.status === 403) return "ไม่มีสิทธิ์ลบแพทย์ในคลินิกนี้";
    return "ลบแพทย์ไม่สำเร็จ กรุณาลองใหม่";
  } catch {
    return "ยังยืนยันการลบไม่ได้ กรุณาตรวจสอบรายชื่อแพทย์ก่อนลองใหม่";
  }
}

export async function canLinkDoctorEmail(tenant: number, email: string) {
  try {
    if (!z.email().safeParse(email).success || await checkAccess(tenant, 0)) return null;
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({ search: email, page: String(page), limit: "100" });
      const response = await backendRequest(
        `/tenants/${tenant}/doctors/account-candidates?${params}`,
      );
      if (!response.ok) return null;
      const { data, pagination } = await response.json();
      if (!Number.isSafeInteger(pagination?.total_pages)) return null;
      if (data?.some((m: { email: string }) => m.email.toLowerCase() === email.toLowerCase()))
        return true;
      if (page >= pagination.total_pages) return false;
    }
  } catch {
    return null;
  }
}

export async function saveDoctor(
  tenant: number,
  id: number,
  kind: "profile" | "hours",
  data: Record<string, unknown>,
  linkAccount = false,
) {
  try {
    const accessError = await checkAccess(tenant, id, true);
    if (accessError) return accessError;
    if (linkAccount && (id || kind !== "profile" || !z.email().safeParse(data.email).success))
      return "กรุณาเลือกอีเมลบัญชีสมาชิก";
    let path = "/tenants/" + tenant + "/doctors" + (id ? "/" + id : "");
    let method: "POST" | "PATCH" | "PUT" = "POST";
    let keys: string[];
    if (kind === "profile") {
      const phone = data.phone_number;
      if (phone != null && (typeof phone !== "string" || !mobilePattern.test(phone)))
        return mobileHint;
      keys = [
        ...fields.map(([k]) => k),
        "specialty_ids",
        "primary_specialty_id",
        "is_active",
      ];
      if (id) {
        method = "PATCH";
        keys = keys.filter(
          (k) => k !== "doctor_code" && k !== "license_number",
        );
      } else keys.push("schedules");
      if (!id || "specialty_ids" in data || "primary_specialty_id" in data) {
        const ids = data.specialty_ids;
        if (
          !Array.isArray(ids) ||
          !ids.every((n) => Number.isSafeInteger(n) && n > 0) ||
          !ids.includes(data.primary_specialty_id)
        )
          return "กรุณาเลือกความเชี่ยวชาญหลัก";
      }
    } else if (id && kind === "hours") {
      keys = ["schedules"];
      method = "PUT";
      path += "/schedules";
    } else return "ข้อมูลไม่ถูกต้อง";
    if (keys.includes("schedules")) {
      if (!Array.isArray(data.schedules)) return "ตารางตรวจไม่ถูกต้อง";
      const error = validateHours(data.schedules as Shift[]);
      if (error) return error;
    }
    const payload = Object.fromEntries(
      Object.entries(data).filter(([key]) => keys.includes(key)),
    );
    if (!Object.keys(payload).length) return "ไม่มีข้อมูลที่เปลี่ยนแปลง";
    const response = await backendRequest(path, method, payload);
    if (response.ok && linkAccount) {
      const created = await response.json().catch(() => null);
      if (!Number.isSafeInteger(created?.id) || created.id < 1 || created.tenant_id !== tenant)
        return { createdId: null, error: "เพิ่มแพทย์แล้ว แต่ไม่พบรหัสแพทย์ กรุณาตรวจสอบจากรายชื่อแพทย์" };
      const error = await changeDoctorAccount(tenant, created.id, "POST", String(payload.email));
      return { createdId: created.id as number, error };
    }
    if (response.ok) return "";
    const detail = await response.json().catch(() => null);
    if (response.status === 409) {
      switch (detail?.error) {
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
    return typeof detail?.error === "string"
      ? detail.error.slice(0, 160)
      : `บันทึกไม่สำเร็จ (${response.status})`;
  } catch {
    return "ยังยืนยันการบันทึกไม่ได้ กรุณาตรวจสอบรายการก่อนลองใหม่";
  }
}
