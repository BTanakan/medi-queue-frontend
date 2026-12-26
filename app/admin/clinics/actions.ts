"use server";

import { auth0 } from "@/src/lib/auth0";
import { backendMe, backendRequest } from "@/src/lib/backend-me";
import { isSuperAdmin } from "@/src/lib/roles";
import { type Clinic, clinicPatch, fromTenant, tenantPayload } from "./clinic";

import { listClinics } from "@/src/lib/clinic-memberships";

const errors: Record<number, string> = {
  400: "กรุณาตรวจสอบข้อมูลคลินิก อีเมล ลิงก์โลโก้ และเวลาเปิด–ปิด",
  401: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่",
  403: "คุณไม่มีสิทธิ์ดำเนินการนี้",
  409: "ชื่อหรือรหัสคลินิกนี้มีอยู่แล้ว",
};

type Operation =
  | { method: "POST"; draft: Clinic }
  | { method: "GET" | "DELETE"; id: number }
  | { method: "PATCH"; id: number; original: Clinic; draft: Clinic };

type Result =
  | { error: string; clinic?: never }
  | { clinic: Clinic; error?: never }
  | { deleted: true; error?: never; clinic?: never };

async function requestClinic(op: Operation): Promise<Result> {
  try {
    const session = await auth0.getSession();
    if (!session?.user?.sub) return { error: errors[401] };
    const me = await backendMe();
    if (!me.ok) return { error: errors[me.status] ?? "ตรวจสอบสิทธิ์ไม่สำเร็จ" };
    const profile = await me.json();
    if (profile?.authenticated !== true || profile.sub !== session.user.sub)
      return { error: errors[403] };
    const superAdmin = isSuperAdmin(profile.user?.role_id);
    let path = "/tenants";
    let payload;
    if (op.method === "POST") {
      if (!superAdmin || op.draft?.id !== 0) return { error: errors[403] };
      payload = tenantPayload(op.draft);
    } else {
      if (!Number.isSafeInteger(op.id) || op.id <= 0)
        return { error: "รหัสคลินิกไม่ถูกต้อง" };
      if (op.method === "DELETE" && !superAdmin) return { error: errors[403] };
      const clinics = await listClinics();
      if (!clinics) return { error: "ตรวจสอบสมาชิกคลินิกไม่สำเร็จ" };
      if (!clinics.some((c) => c.id === op.id)) return { error: errors[403] };
      path += "/" + op.id;
      if (op.method === "PATCH") {
        if (op.original.id !== op.id) return { error: errors[400] };
        payload = clinicPatch(op.original, op.draft);
        if ("is_active" in payload && !superAdmin)
          return { error: errors[403] };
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
    return { clinic: fromTenant(await response.json()) };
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
