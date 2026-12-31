import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePostUser } from "@/src/features/users/hooks/use-post-user";
import { usePatchUser } from "@/src/features/users/hooks/use-patch-user";
import {
  clinicRoles,
  MemberEmailSchema,
  type Member,
  type UpdateUserRequest,
} from "@/src/features/users/types/users.types";
import { thaiRoleName } from "@/src/lib/roles";
import ContactFields from "../components/ContactFields";
import { Button, Input, Select } from "../components/ui";
import { readContact, userError } from "./model";

type Props = {
  member?: Member;
  clinicName: string;
  currentEmail: string | null;
  tenantId: number;
  members: Member[];
  onClose: () => void;
  onSave: () => void;
};

export default function MemberDialog({
  member,
  clinicName,
  currentEmail,
  tenantId,
  members,
  onClose,
  onSave,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const self = !!member?.email && member.email.trim().toLowerCase() === currentEmail?.trim().toLowerCase();
  const create = usePostUser(tenantId);
  const update = usePatchUser(tenantId);
  const isPending = create.isPending || update.isPending;
  const callbacks = {
    onSuccess: onSave,
    onError: (cause: Error) => setError(userError(cause)),
  };
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError("");
    const data = new FormData(event.currentTarget);
    const role_id = Number(data.get("role_id"));
    const result = MemberEmailSchema.safeParse(member ? member.email : data.get("email"));
    if (!result.success) {
      setError("กรุณาระบุอีเมลที่ถูกต้อง");
      return;
    }
    const email = result.data;
    if (member) {
      const contact = readContact(data);
      const body: Omit<UpdateUserRequest, "email"> = {};
      for (const key of ["first_name", "last_name"] as const) {
        const value = contact[key];
        if (value === member[key]) continue;
        if (!value || value.length > 100) {
          setError(
            "กรุณาระบุชื่อหรือนามสกุลที่แก้ไขให้มีความยาว 1–100 ตัวอักษร",
          );
          return;
        }
        body[key] = value;
      }
      if (contact.phone_number !== (member.phone_number || null))
        body.phone_number = contact.phone_number ?? "";
      // The API rejects even unchanged role/status fields for protected accounts.
      if (!self && clinicRoles.includes(role_id) && role_id !== member.role_id)
        body.role_id = role_id;
      if (!self && data.has("is_active") !== member.is_active)
        body.is_active = data.has("is_active");
      if (!Object.keys(body).length) {
        setError("ยังไม่มีข้อมูลที่เปลี่ยนแปลง");
        return;
      }
      update.mutate({ email, ...body }, callbacks);
      return;
    }
    if (
      members.some((m) => m.tenant_id === tenantId &&
        m.email?.trim().toLowerCase() === email.toLowerCase())
    ) {
      setError("ผู้ใช้นี้เป็นสมาชิกของคลินิกแล้ว");
      return;
    }
    create.mutate({ email, role_id }, callbacks);
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        if (isPending) event.preventDefault();
      }}
      onClose={onClose}
      aria-labelledby="member-title"
      className="fixed inset-0 m-auto w-[92%] max-w-lg rounded-xl bg-white text-zinc-950 shadow-xl backdrop:bg-black/45"
    >
      <form
        onSubmit={submit}
        className="grid gap-5 p-6 [&_label]:grid [&_label]:gap-2"
      >
        <div className="flex items-center justify-between">
          <h2 id="member-title" className="text-xl font-bold">
            {member ? "แก้ไขสมาชิก" : "เพิ่มผู้ใช้เข้าคลินิก"}
          </h2>
          <button
            disabled={isPending}
            type="button"
            className="size-8 rounded text-xl hover:bg-zinc-100"
            aria-label="ปิด"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {member ? (
          <>
            <div className="rounded-md bg-zinc-100 p-3 wrap-anywhere">
              <b>{member.tenant_name}</b>
              <p>{member.email}</p>
            </div>
            <ContactFields person={member} />
          </>
        ) : (
          <>
            <b>{clinicName}</b>
            <label>
              อีเมลของบัญชีที่มีอยู่
              <Input
                required
                type="email"
                name="email"
                placeholder="staff@example.org"
              />
            </label>
          </>
        )}
        <label>
          บทบาทในคลินิก
          <Select
            disabled={self || isPending}
            name="role_id"
            defaultValue={member?.role_id ?? 3}
          >
            {member?.role_id && !clinicRoles.includes(member.role_id) && (
              <option value={member.role_id} disabled>
                {thaiRoleName(member.role_id) ?? "บทบาทเดิม"}
              </option>
            )}
            {clinicRoles.map((id) => (
              <option key={id} value={id}>
                {thaiRoleName(id)}
              </option>
            ))}
          </Select>
        </label>
        {member && (
          <label className="grid-cols-[1fr_auto] items-center">
            เปิดใช้งานในคลินิก
            <input
              type="checkbox"
              disabled={self || isPending}
              role="switch"
              name="is_active"
              defaultChecked={member.is_active ?? false}
              className="h-6 w-11 cursor-pointer appearance-none rounded-full bg-zinc-300 p-1 checked:bg-(--accent) before:block before:size-4 before:rounded-full before:bg-black before:transition-transform checked:before:translate-x-5"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
          <Button disabled={isPending} onClick={() => dialog.current?.close()}>
            ยกเลิก
          </Button>
          <Button primary disabled={isPending} type="submit">
            {isPending ? "กำลังบันทึก…" : member ? "บันทึก" : "เพิ่มผู้ใช้"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
