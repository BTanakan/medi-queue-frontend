"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useUsers } from "@/src/features/users/hooks/use-users";
import { clinicRoles, type Member } from "@/src/features/users/types/users.types";
import Link from "next/link";
import { Button, Input, Select } from "../components/ui";
import Icon from "../admin/clinics/Icon";
import { thaiRoleName } from "@/src/lib/roles";
import MemberDialog from "./MemberDialog";
import MemberList from "./MemberList";
import RoleDialog from "./RoleDialog";
import { fullName, userError } from "./model";

type Props = {
  currentUserId: string;
  initialTenantId?: number;
  tenants: { id: number; name: string }[];
  superAdmin: boolean;
};

export default function Directory(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <DirectoryContent {...props} />
    </QueryClientProvider>
  );
}

function DirectoryContent({
  tenants,
  superAdmin,
  currentUserId,
  initialTenantId,
}: Props) {
  const [tenantId, setTenantId] = useState(
    superAdmin ? 0 : initialTenantId || tenants[0]?.id || 0,
  );
  const users = useUsers(superAdmin ? null : tenantId);
  const members = users.isError ? [] : (users.data ?? []);
  const clinics = new Map(tenants.map((t) => [t.id, t.name]));
  for (const m of members) {
    if (m.tenant_id && m.tenant_name) clinics.set(m.tenant_id, m.tenant_name);
  }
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
    {
      key: "inactive",
      label: "ปิดใช้งาน",
      count: scope.filter((m) => m.is_active === false).length,
    },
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
  function selectClinic(id: number) {
    setTenantId(id);
    reset();
  }
  function saved() {
    if (editing === "add") reset();
    setNotice(editing === "add" ? "เพิ่มผู้ใช้แล้ว" : "บันทึกการแก้ไขแล้ว");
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
          {!superAdmin && (
            <Button
              primary
              disabled={!users.isSuccess}
              onClick={() => setEditing("add")}
            >
              <Icon name="plus" />
              เพิ่มผู้ใช้
            </Button>
          )}
        </div>
      </div>
      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 px-4 py-4 lg:px-6">
          <div className="flex flex-wrap items-center gap-2 font-bold">
            <Icon name="clinic" />
            {(superAdmin || clinics.size > 0) && (
              <Select
                aria-label="ขอบเขตคลินิก"
                value={tenantId}
                onChange={(e) => selectClinic(Number(e.target.value))}
              >
                {superAdmin && <option value={0}>ทุกคลินิก</option>}
                {!superAdmin && !clinics.has(tenantId) && (
                  <option value={tenantId}>คลินิก #{tenantId}</option>
                )}
                {Array.from(clinics, ([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            )}
            {!superAdmin && (
              <form
                key={tenantId}
                className="flex items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const id = Number(
                    new FormData(event.currentTarget).get("tenant_id"),
                  );
                  if (id === tenantId) void users.refetch();
                  else selectClinic(id);
                }}
              >
                <Input
                  name="tenant_id"
                  aria-label="รหัสคลินิก"
                  placeholder="รหัสคลินิก"
                  type="number"
                  min={1}
                  max={2147483647}
                  required
                />
                <Button type="submit">เปิดคลินิก</Button>
              </form>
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
        {!superAdmin && !tenantId ? (
          <p className="p-8 text-center">กรอกรหัสคลินิกที่คุณมีสิทธิ์จัดการ</p>
        ) : users.isPending ? (
          <p role="status" className="p-8 text-center">
            กำลังโหลดผู้ใช้…
          </p>
        ) : users.isError ? (
          <div role="alert" className="grid justify-items-center gap-3 p-8">
            {userError(users.error)}
            <Button onClick={() => void users.refetch()}>ลองอีกครั้ง</Button>
          </div>
        ) : rows.length ? (
          <MemberList
            rows={rows}
            all={all}
            superAdmin={superAdmin}
            onEdit={setEditing}
          />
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
      {superAdmin && editing && editing !== "add" && (
        <RoleDialog
          member={editing}
          self={editing.user_id === currentUserId}
          onClose={() => setEditing(null)}
          onSave={() => {
            setNotice("บันทึกบทบาทระบบแล้ว");
            setEditing(null);
          }}
        />
      )}
      {!superAdmin && editing && (
        <MemberDialog
          member={editing === "add" ? undefined : editing}
          clinicName={clinics.get(tenantId) ?? `คลินิก #${tenantId}`}
          currentUserId={currentUserId}
          members={members}
          tenantId={tenantId}
          onClose={() => setEditing(null)}
          onSave={saved}
        />
      )}
    </>
  );
}
