import { ApiError } from "@/src/lib/api/fetcher";
import type { Member } from "@/src/features/users/types/users.types";

export type Contact = Pick<Member, "first_name" | "last_name" | "phone_number">;

export function fullName(person: Contact) {
  return [person.first_name, person.last_name].filter(Boolean).join(" ");
}

export function phoneDigits(value: string) {
  return value
    .trim()
    .replace(/^\+66\s*(?:\(0\))?/, "0")
    .replace(/\D/g, "");
}

export function formatPhone(value: string | null) {
  if (!value) return "";
  const digits = phoneDigits(value);
  const prefix = digits.startsWith("02") ? 2 : 3;
  return [
    digits.slice(0, prefix),
    digits.slice(prefix, prefix + 3),
    digits.slice(prefix + 3),
  ]
    .filter(Boolean)
    .join("-");
}

export function readContact(data: FormData): Contact {
  const value = (key: string) => data.get(key)?.toString().trim() || null;
  return {
    first_name: value("first_name"),
    last_name: value("last_name"),
    phone_number: phoneDigits(value("phone_number") ?? "") || null,
  };
}

export function userError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return "กรุณาตรวจสอบข้อมูลอีกครั้ง";
      case 401:
        return "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่";
      case 403:
        return "คุณไม่มีสิทธิ์จัดการผู้ใช้ในคลินิกนี้";
      case 404:
        return "ไม่พบบัญชีหรือสมาชิกนี้";
      case 409:
        return "สมาชิกซ้ำ หรือไม่สามารถเปลี่ยนสิทธิ์และสถานะของตนเองหรือเจ้าของคลินิกได้";
    }
  }
  return "ดำเนินการไม่สำเร็จ กรุณาลองใหม่";
}
