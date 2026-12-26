"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, Input, Select } from "../components/ui";
import Icon from "../admin/clinics/Icon";
import { thaiRoleName } from "@/src/lib/roles";
import MemberDialog from "./MemberDialog";
import MemberList from "./MemberList";
import { clinicRoles, fullName, type Member } from "./model";

type Props = {
  members: Member[];
  tenants: { id: number; name: string }[];
  superAdmin: boolean;
};

export default function Directory({
  members: initial,
  tenants,
  superAdmin,
}: Props) {
  const [members, setMembers] = useState(initial);
  const [tenantId, setTenantId] = useState(superAdmin ? 0 : tenants[0].id);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState(0);
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Member | "add" | null>(null);
  const [notice, setNotice] = useState("");
  const all = superAdmin && tenantId === 0;
  const scope = members.filter((m) => all || m.tenant_id === tenantId);
  const active = scope.filter((m) => m.is_active).length;
  const filters = [
    { key: "all", label: "ทั้งหมด", count: scope.length },
    { key: "active", label: "ใช้งาน", count: active },
    { key: "inactive", label: "ปิดใช้งาน", count: scope.length - active },
  ];
  const term = query.trim().toLowerCase();
  const rows = scope.filter(
    (m) =>
      (!role || role === m.role_id) &&
      (status === "all" || m.is_active === (status === "active")) &&
      [fullName(m), m.email, m.phone_number, m.user_id, m.tenant_name].some(
        (field) => field?.toLowerCase().includes(term),
      ),
  );
  function reset() {
    setQuery("");
    setRole(0);
    setStatus("all");
    setNotice("");
  }
  function save(value: Member) {
    if (editing === "add") {
      setMembers([value, ...members]);
      setTenantId(value.tenant_id);
      reset();
      setNotice("เพิ่มผู้ใช้ใน" + value.tenant_name + "แล้ว");
    } else {
      setMembers(members.map((m) => (m === editing ? value : m)));
      setNotice("บันทึกการแก้ไขใน" + value.tenant_name + "แล้ว");
    }
    setEditing(null);
  }
  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold">จัดการผู้ใช้</h1>
        <div className="flex items-center gap-5">
          <Link href="/profile" className="font-semibold hover:underline">
            โปรไฟล์ของฉัน
          </Link>
          <Button primary onClick={() => setEditing("add")}>
            <Icon name="plus" />
            เพิ่มผู้ใช้
          </Button>
        </div>
      </div>
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 px-4 py-4 lg:px-6">
          <div className="flex items-center gap-2 font-bold">
            <Icon name="clinic" />
            {superAdmin ? (
              <Select
                aria-label="ขอบเขตคลินิก"
                value={tenantId}
                onChange={(e) => {
                  setTenantId(Number(e.target.value));
                  reset();
                }}
              >
                <option value={0}>ทุกคลินิก</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            ) : (
              tenants[0].name
            )}
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="relative min-w-48 flex-1 sm:w-80">
              <span className="pointer-events-none absolute top-2.5 right-3 text-zinc-400">
                <Icon name="search" />
              </span>
              <Input
                aria-label="ค้นหาผู้ใช้"
                placeholder="ค้นหาชื่อ อีเมล เบอร์โทร หรือ ID"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Select
              aria-label="บทบาทในคลินิก"
              value={role}
              onChange={(e) => setRole(Number(e.target.value))}
            >
              <option value={0}>ทุกบทบาท</option>
              {clinicRoles.map((id) => (
                <option key={id} value={id}>
                  {thaiRoleName(id)}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 px-4 lg:px-6">
          {filters.map((f) => (
            <button
              key={f.key}
              aria-pressed={status === f.key}
              onClick={() => setStatus(f.key)}
              className="flex items-center gap-1.5 border-b-[3px] border-transparent py-4 text-xs font-bold text-zinc-500 aria-pressed:border-(--accent) aria-pressed:text-black sm:text-sm"
            >
              {f.label}
              <span className="rounded bg-zinc-100 px-1.5 text-xs">
                {f.count}
              </span>
            </button>
          ))}
          <span role="status" className="ml-auto text-xs text-green-800">
            {notice}
          </span>
        </div>
        {rows.length ? (
          <MemberList rows={rows} all={all} onEdit={setEditing} />
        ) : (
          <div className="grid justify-items-center gap-4 py-16">
            <strong>ไม่พบผู้ใช้ที่ตรงกับตัวกรอง</strong>
            <Button onClick={reset}>ล้างตัวกรอง</Button>
          </div>
        )}
        <footer className="border-t border-zinc-200 px-6 py-4 text-xs text-zinc-500">
          แสดง {rows.length} จาก {scope.length} รายการ
        </footer>
      </section>
      {editing && (
        <MemberDialog
          member={editing === "add" ? undefined : editing}
          tenants={tenants}
          members={members}
          tenantId={tenantId}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </>
  );
}
