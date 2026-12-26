"use server";
import { auth0 } from "@/src/lib/auth0";
import { backendRequest } from "@/src/lib/backend-me";
import { managementClinics } from "@/src/lib/clinic-memberships";
import { fields, mobileHint, mobilePattern, validateHours, type Shift } from "./model";

async function checkAccess(tenant: number, id: number) {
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
  if (!clinics.some((c) => c.id === tenant)) return "ไม่มีสิทธิ์จัดการคลินิกนี้";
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

export async function saveDoctor(
  tenant: number,
  id: number,
  kind: "profile" | "hours" | "holiday",
  data: Record<string, unknown>,
) {
  try {
    const accessError = await checkAccess(tenant, id);
    if (accessError) return accessError;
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
    } else if (id && kind === "holiday") {
      keys = ["start_at", "end_at", "holiday_type", "reason"];
      path += "/holidays";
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
    if (response.ok) return "";
    if (response.status === 409) return "ข้อมูลซ้ำหรือช่วงเวลาทับซ้อน";
    const detail = await response.json().catch(() => null);
    return typeof detail?.error === "string"
      ? detail.error.slice(0, 160)
      : `บันทึกไม่สำเร็จ (${response.status})`;
  } catch {
    return "ยังยืนยันการบันทึกไม่ได้ กรุณาตรวจสอบรายการก่อนลองใหม่";
  }
}
