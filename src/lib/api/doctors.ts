import "server-only";
import { z } from "zod";
import { managementClinics } from "../clinic-memberships";
import { backendRequest } from "../backend-me";
import { fields, mobileHint, mobilePattern, validateHours, type Shift } from "@/app/doctors/model";

export const doctorRoutes = [
  { pattern: /^(doctor-clinics|specialties)$/, methods: ["GET"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors$/, methods: ["GET", "POST"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/account-candidates$/, methods: ["GET"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/[1-9]\d*$/, methods: ["GET", "PATCH", "DELETE"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/[1-9]\d*\/account$/, methods: ["GET", "POST", "PATCH", "DELETE"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/[1-9]\d*\/schedules$/, methods: ["GET", "POST", "PUT"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/[1-9]\d*\/(holidays|schedules\/[1-9]\d*\/breaks)$/, methods: ["GET", "POST"] },
  { pattern: /^tenants\/[1-9]\d*\/doctors\/[1-9]\d*\/(holidays|schedules(?:\/[1-9]\d*\/breaks)?)\/[1-9]\d*$/, methods: ["GET", "PATCH", "DELETE"] },
];

function doctorPayload(id: number, kind: "profile" | "hours", data: Record<string, unknown>, admin: boolean) {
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
    if (!admin) keys = keys.filter((key) => key !== "is_active");
    if (id) {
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
  return payload;
}

export async function prepareDoctorRequest(
  subject: string, endpoint: string, method: string, params: URLSearchParams, body: unknown,
) {
  const fail = (message: string, status = 400) => Response.json({ message }, { status });
  const clinics = await managementClinics(subject);
  if (clinics === false) return fail("ไม่มีสิทธิ์จัดการแพทย์", 403);
  if (!clinics) return fail("ตรวจสอบสิทธิ์คลินิกไม่สำเร็จ", 502);
  if (endpoint === "/doctor-clinics") {
    const selected = clinics.find(c => c.id === Number(params.get("tenant_id"))) ?? clinics[0];
    if (selected?.role === 2 && !selected.timezone) {
      const info = await backendRequest("/tenants/" + selected.id).catch(() => null);
      const result = info?.ok ? await info.json().catch(() => null) : null;
      selected.timezone = (result?.data ?? result)?.timezone;
    }
    return Response.json(clinics, { headers: { "Cache-Control": "private, no-store" } });
  }
  if (endpoint === "/specialties") return { body };
  const [, , tenantId, , doctorId, resource] = endpoint.split("/");
  const tenant = Number(tenantId);
  const clinic = clinics.find(c => c.id === tenant);
  if (!clinic) return fail("ไม่มีสิทธิ์จัดการคลินิกนี้", 403);
  const admin = clinic.role === 2;
  const account = resource === "account" || doctorId === "account-candidates";
  if (account && !admin) return fail("ไม่มีสิทธิ์จัดการบัญชีแพทย์ในคลินิกนี้", 403);
  if (method === "GET") return { body };
  const id = Number(doctorId ?? 0);
  if (!Number.isSafeInteger(id)) return fail("รหัสแพทย์ไม่ถูกต้อง");
  if (!admin) {
    if (clinic.role !== 4 || !id || (!resource && method === "DELETE"))
      return fail("ไม่มีสิทธิ์จัดการแพทย์", 403);
    const response = await backendRequest(`/tenants/${tenant}/doctors/${id}`);
    const result = response.ok ? await response.json() : null;
    const record = result?.data ?? result;
    if (record?.id !== id || record.tenant_id !== tenant || record.is_owner !== true)
      return fail("ไม่มีสิทธิ์แก้ไขข้อมูลแพทย์คนนี้", 403);
  }
  if (method === "DELETE") return { body: undefined };
  const data = z.record(z.string(), z.unknown()).safeParse(body);
  if (!data.success) return fail("ข้อมูลไม่ถูกต้อง");
  if (account) {
    const address = z.string().trim().pipe(z.email()).safeParse(data.data.email);
    return address.success ? { body: { email: address.data } } : fail("กรุณาเลือกอีเมลสมาชิก");
  }
  if (resource && method !== "PUT") return { body };
  try {
    const payload = doctorPayload(id, resource ? "hours" : "profile", data.data, admin);
    return typeof payload === "string" ? fail(payload) : { body: payload };
  } catch {
    return fail("ตารางตรวจไม่ถูกต้อง");
  }
}
