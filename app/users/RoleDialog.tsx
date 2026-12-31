import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UsersKeys } from "@/src/features/users/hooks/users.keys";
import { resourceService } from "@/src/features/users/services/users.services";
import type { Member } from "@/src/features/users/types/users.types";
import { ApiError } from "@/src/lib/api/fetcher";
import { assignablePlatformRoles, thaiRoleName } from "@/src/lib/roles";
import { Button, Select } from "../components/ui";
import { fullName, userError } from "./model";

function roleError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403) return "คุณไม่มีสิทธิ์จัดการบทบาทระบบของบัญชีนี้";
    if (error.status === 404) return "ไม่พบผู้ใช้หรือบทบาทระบบ";
    if (error.status === 409) return "ผู้ใช้มีบทบาทระบบแล้ว กรุณาโหลดข้อมูลใหม่";
  }
  return userError(error);
}

type Props = {
  member: Member & { user_id: string };
  self: boolean;
  onClose: () => void;
  onSave: () => void;
};

export default function RoleDialog({ member, self, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number>();
  const client = useQueryClient();
  const role = useQuery({
    queryKey: UsersKeys.role(member.user_id),
    queryFn: ({ signal }) => resourceService.getRole(member.user_id, signal),
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
  });
  const save = useMutation({
    mutationFn: ({ current, next }: { current: number | null; next: number | null }) =>
      resourceService.saveRole(member.user_id, current, next),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: UsersKeys.list(null) });
      onSave();
    },
  });
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function submit(next: number | null) {
    if (self || !role.isSuccess || save.isPending || next === role.data) return;
    if (next === null && !window.confirm("ยืนยันการลบบทบาทระบบของผู้ใช้นี้?")) return;
    save.mutate({ current: role.data, next });
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="role-title"
      onCancel={(event) => {
        if (save.isPending) event.preventDefault();
      }}
      onClose={onClose}
      className="fixed inset-0 m-auto w-[92%] max-w-lg rounded-xl bg-white text-zinc-950 shadow-xl backdrop:bg-black/45"
    >
      <div className="grid gap-5 p-6">
        <h2 id="role-title" className="text-xl font-bold">บทบาทระบบ</h2>
        <div className="rounded-md bg-zinc-100 p-3 wrap-anywhere">
          <b>{fullName(member) || member.email || member.user_id}</b>
          {fullName(member) && <p>{member.email}</p>}
          <code className="text-xs">{member.user_id}</code>
        </div>
        {role.isPending ? (
          <p role="status">กำลังโหลดบทบาทระบบ…</p>
        ) : role.isError ? (
          <div className="grid gap-3">
            <p role="alert">{roleError(role.error)}</p>
            <Button onClick={() => void role.refetch()}>ลองอีกครั้ง</Button>
          </div>
        ) : (
          <>
            <p>บทบาทปัจจุบัน · <b>{role.data === null ? "ยังไม่ได้กำหนด" : thaiRoleName(role.data) ?? `#${role.data}`}</b></p>
            {self ? (
              <p className="text-sm">คุณไม่สามารถเปลี่ยนบทบาทระบบของตัวเองได้</p>
            ) : (
              <label className="grid gap-2">
                บทบาทระบบใหม่
                <Select
                  value={selected ?? ""}
                  disabled={save.isPending}
                  onChange={(event) => setSelected(Number(event.target.value))}
                >
                  <option value="" disabled>เลือกบทบาท</option>
                  {assignablePlatformRoles.map((id) => (
                    <option key={id} value={id} disabled={id === role.data}>
                      {thaiRoleName(id)}
                    </option>
                  ))}
                </Select>
                <small>การเปลี่ยนแปลงนี้ไม่กระทบบทบาทในคลินิก</small>
              </label>
            )}
          </>
        )}
        {save.isError && <p role="alert" className="text-red-700">{roleError(save.error)}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {!self && role.isSuccess && role.data !== null && (
            <button
              className="mr-auto text-sm font-semibold text-red-700 hover:underline"
              disabled={save.isPending}
              onClick={() => submit(null)}
            >
              ลบบทบาทระบบ
            </button>
          )}
          <Button disabled={save.isPending} onClick={() => dialog.current?.close()}>ปิด</Button>
          {!self && role.isSuccess && (
            <Button
              primary
              disabled={save.isPending || selected === undefined}
              onClick={() => selected !== undefined && submit(selected)}
            >
              {save.isPending ? "กำลังบันทึก…" : role.data === null ? "เพิ่มบทบาท" : "เปลี่ยนบทบาท"}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
