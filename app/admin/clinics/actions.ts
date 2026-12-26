"use server";

import { auth0 } from "@/src/lib/auth0";
import { backendMe, backendRequest } from "@/src/lib/backend-me";
import { canAccessManagement, thaiRoleName, userRoleId } from "@/src/lib/roles";
import { type Clinic, clinicPatch, fromTenant, tenantPayload } from "./clinic";

const errors: Record<number, string> = {
  400: "กรุณาตรวจสอบข้อมูลคลินิก อีเมล ลิงก์โลโก้ และเวลาเปิด–ปิด",
  401: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่",
  403: "คุณไม่มีสิทธิ์ดำเนินการนี้",
  404: "ไม่พบคลินิกนี้",
  409: "ข้อมูลขัดแย้งกับข้อมูลเดิม กรุณาตรวจสอบรายการคลินิก",
};

type Operation =
  | { method: "POST"; draft: Clinic }
  | { method: "GET" | "DELETE"; id: number }
  | { method: "PATCH"; id: number; original: Clinic; draft: Clinic };

type Result =
  | { error: string; clinic?: never }
  | { clinic: Clinic; role: string | null; error?: never }
  | { deleted: true; error?: never; clinic?: never };

async function getClinicRole(id: number): Promise<string | null> {
  try {
    const response = await backendRequest(`/tenants/${id}/me`);
    if (!response.ok) return null;
    const member = await response.json();
    if (member.tenant_id !== id) return null;
    return thaiRoleName(member.role_id) ??
      (typeof member.role_name === "string" ? member.role_name : null);
  } catch {
    return null;
  }
}

async function requestClinic(op: Operation): Promise<Result> {
  try {
    const session = await auth0.getSession();
    if (!session?.user?.sub) return { error: errors[401] };
    const me = await backendMe();
    if (!me.ok) return { error: errors[me.status] ?? "ตรวจสอบสิทธิ์ไม่สำเร็จ" };
    const profile = await me.json();
    if (profile?.authenticated !== true || profile.sub !== session.user.sub)
      return { error: errors[403] };
    if (!canAccessManagement(userRoleId(profile.user)))
      return { error: errors[403] };

    let path = "/tenants";
    let payload;
    if (op.method === "POST") {
      if (op.draft?.id !== 0) return { error: errors[400] };
      payload = tenantPayload(op.draft);
    } else {
      if (!Number.isSafeInteger(op.id) || op.id <= 0)
        return { error: "รหัสคลินิกไม่ถูกต้อง" };
      path += "/" + op.id;
      if (op.method === "PATCH") {
        if (op.original.id !== op.id) return { error: errors[400] };
        payload = clinicPatch(op.original, op.draft);
        if (!Object.keys(payload).length)
          return { error: "ไม่มีข้อมูลที่เปลี่ยนแปลง" };
      }
    }
    const response = await backendRequest(path, op.method, payload);
    if (!response.ok)
      return {
        error:
          errors[response.status] ??
          `ดำเนินการไม่สำเร็จ (${response.status}) กรุณาลองอีกครั้ง`,
      };
    if (op.method === "DELETE") return { deleted: true };
    const clinic = fromTenant(await response.json());
    if (op.method !== "POST" && clinic.id !== op.id)
      return { error: "ข้อมูลไม่ตรงกับคลินิกที่เลือก" };
    return { clinic, role: await getClinicRole(clinic.id) };
  } catch {
    return {
      error:
        op.method === "GET"
          ? "โหลดข้อมูลคลินิกไม่สำเร็จ"
          : "ยังยืนยันผลไม่ได้ กรุณารีเฟรชรายการก่อนลองใหม่",
    };
  }
}

export async function createClinic(draft: Clinic) {
  return requestClinic({ method: "POST", draft });
}

export async function getClinic(id: number) {
  return requestClinic({ method: "GET", id });
}

export async function updateClinic(original: Clinic, draft: Clinic) {
  return requestClinic({ method: "PATCH", id: draft.id, original, draft });
}

export async function deleteClinic(id: number) {
  return requestClinic({ method: "DELETE", id });
}
