import { thaiRoleName } from "@/src/lib/roles";
import type { Member } from "@/src/features/users/types/users.types";
import { fullName } from "./model";

type Props = {
  rows: Member[];
  all: boolean;
  superAdmin: boolean;
  onEdit: (member: Member) => void;
};

export default function MemberList({ rows, all, superAdmin, onEdit }: Props) {
  const action = superAdmin ? "บทบาทระบบ" : "แก้ไข";
  return (
    <div>
      <div className="hidden grid-cols-[2fr_1.4fr_1fr_1fr_7rem] gap-4 border-y border-zinc-200 bg-zinc-50 px-6 py-3 text-xs font-bold text-zinc-600 lg:grid">
        <span>ผู้ใช้ / อีเมล</span>
        <span>{all ? "คลินิก" : "เบอร์โทรศัพท์"}</span>
        <span>{superAdmin ? "บทบาทคลินิก / ระบบ" : "บทบาทในคลินิก"}</span>
        <span>สถานะ</span>
        <span className="text-right">จัดการ</span>
      </div>
      <ul className="divide-y divide-zinc-100">
        {rows.map((m, index) => {
          const name = fullName(m);
          return (
            <li
              key={`${m.tenant_id}:${m.user_id ?? m.email ?? index}`}
              className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 hover:bg-zinc-50 lg:grid-cols-[2fr_1.4fr_1fr_1fr_7rem] lg:gap-4 lg:px-6"
            >
              <div className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-100 font-bold text-zinc-700">
                  {(name || m.email || "?")[0].toUpperCase()}
                </span>
                <div className="min-w-0">
                  <strong className="block truncate">
                    {name || m.email || "ยังไม่มีข้อมูลชื่อ"}
                  </strong>
                  <p
                    className="truncate text-xs text-zinc-500"
                    title={m.user_id ?? m.email ?? undefined}
                  >
                    {name && m.email ? m.email : m.user_id}
                  </p>
                </div>
              </div>
              <div>
                {all
                  ? (m.tenant_name ?? "ยังไม่สังกัดคลินิก")
                  : m.phone_number || "ไม่ระบุเบอร์โทร"}
              </div>
              <div>
                <b className="text-sm">{thaiRoleName(m.role_id) ?? "—"}</b>
                {superAdmin && (
                  <small className="block text-zinc-500">
                    ระบบ · {thaiRoleName(m.platform_role_id) ?? "—"}
                  </small>
                )}
              </div>
              {m.is_active === null ? (
                <span>—</span>
              ) : (
                <span
                  className={
                    "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold " +
                    (m.is_active
                      ? "bg-[#ecffd6] text-green-950"
                      : "bg-zinc-100 text-zinc-600")
                  }
                >
                  <span
                    className={
                      "size-2 rounded-full " +
                      (m.is_active ? "bg-[#66ce00]" : "bg-zinc-400")
                    }
                  />
                  {m.is_active ? "ใช้งาน" : "ปิดใช้งาน"}
                </span>
              )}
              <button
                className="justify-self-end rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-semibold hover:border-zinc-900"
                aria-label={action + " " + (name || m.email || m.user_id)}
                disabled={superAdmin ? !m.user_id : !m.email}
                title={!superAdmin && !m.email ? "ไม่สามารถแก้ไขสมาชิกที่ไม่มีอีเมล" : undefined}
                onClick={() => onEdit(m)}
              >
                {action}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
