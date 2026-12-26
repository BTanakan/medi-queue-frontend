import { useEffect, useRef, useState, type FormEvent } from "react";
import { thaiRoleName } from "@/src/lib/roles";
import ContactFields from "../components/ContactFields";
import { Button, Input, Select } from "../components/ui";
import { clinicRoles, readContact, type Member } from "./model";

type Props = {
  member?: Member;
  tenants: { id: number; name: string }[];
  tenantId: number;
  members: Member[];
  onClose: () => void;
  onSave: (value: Member) => void;
};

export default function MemberDialog({
  member,
  tenants,
  tenantId,
  members,
  onClose,
  onSave,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const role_id = Number(data.get("role_id"));
    if (member) {
      onSave({
        ...member,
        ...readContact(data),
        role_id,
        is_active: data.has("is_active"),
      });
      return;
    }
    const user_id = String(data.get("user_id")).trim().toLowerCase();
    const tenant = tenants.find((t) => t.id === Number(data.get("tenant_id")));
    if (!tenant) return;
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(user_id)) {
      setError("กรุณาระบุ User ID ในรูปแบบ UUID");
      return;
    }
    const existing = members.find((m) => m.user_id === user_id);
    if (
      members.some((m) => m.user_id === user_id && m.tenant_id === tenant.id)
    ) {
      setError("ผู้ใช้นี้เป็นสมาชิกของคลินิกแล้ว");
      return;
    }
    onSave({
      user_id,
      tenant_id: tenant.id,
      tenant_name: tenant.name,
      role_id,
      is_active: true,
      email: existing?.email ?? null,
      first_name: existing?.first_name ?? null,
      last_name: existing?.last_name ?? null,
      phone_number: existing?.phone_number ?? null,
      platform_role_id: existing?.platform_role_id,
    });
  }
  return (
    <dialog
      ref={dialog}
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
              <code className="text-xs">{member.user_id}</code>
            </div>
            <ContactFields person={member} />
          </>
        ) : (
          <>
            <label>
              คลินิก
              <Select name="tenant_id" defaultValue={tenantId || ""} required>
                <option value="" disabled>
                  เลือกคลินิก
                </option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              User ID ของบัญชีที่มีอยู่
              <Input
                required
                name="user_id"
                placeholder="00000000-0000-4000-8000-000000000001"
              />
            </label>
          </>
        )}
        <label>
          บทบาทในคลินิก
          <Select name="role_id" defaultValue={member?.role_id ?? 3}>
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
              role="switch"
              name="is_active"
              defaultChecked={member.is_active}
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
          <Button onClick={() => dialog.current?.close()}>ยกเลิก</Button>
          <Button primary type="submit">
            {member ? "บันทึก" : "เพิ่มผู้ใช้"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
