"use client";

import { useEffect, useState, useTransition } from "react";
import { resourceService } from "@/src/features/users/services/users.services";
import type { Member } from "@/src/features/users/types/users.types";
import { thaiRoleName } from "@/src/lib/roles";
import { canLinkDoctorEmail } from "@/src/features/doctors/services/doctors.services";

const pageSize = 5;

function restriction(member: Member, members: Member[]) {
  if (!member.email?.trim()) return "ไม่มีอีเมล";
  if (!member.is_active) return "สมาชิกถูกระงับ";
  if (member.role_id !== 3 && member.role_id !== 4) return "เชื่อมได้เฉพาะพนักงานหรือแพทย์";
  const email = member.email.trim().toLowerCase();
  if (members.some((m) => m !== member && m.email?.trim().toLowerCase() === email))
    return "อีเมลซ้ำในคลินิก";
  return "";
}

export default function NewDoctorEmail({ tenant }: { tenant: number }) {
  const [members, setMembers] = useState<Member[] | null>();
  const [attempt, setAttempt] = useState(0);
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [verified, setVerified] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    resourceService.getAll(tenant, signal).then(
      (rows) => {
        if (!signal.aborted) setMembers(rows.filter((m) => m.tenant_id === tenant));
      },
      () => {
        if (!signal.aborted) setMembers(null);
      },
    );
    return () => controller.abort();
  }, [tenant, attempt]);

  const term = query.trim().toLowerCase();
  const filtered = (members ?? []).filter((m) =>
    [m.first_name, m.last_name, m.email].join(" ").toLowerCase().includes(term),
  );
  const pages = Math.ceil(filtered.length / pageSize);

  function choose(address: string) {
    setEmail(address);
    setVerified("");
    setError("");
    start(async () => {
      const allowed = await canLinkDoctorEmail(tenant, address).catch(() => null);
      if (allowed) setVerified(address);
      else setError(allowed === null
        ? "ตรวจสอบสิทธิ์ไม่สำเร็จ กรุณาเลือกบัญชีอีกครั้ง"
        : "บัญชีนี้อาจเชื่อมกับแพทย์แล้ว หรือไม่เข้าเงื่อนไขการเชื่อมบัญชี");
    });
  }

  return (
    <div className="col-span-full grid min-w-0 gap-3">
      <label>
        ค้นหาสมาชิกในคลินิก
        <input type="search" placeholder="ชื่อ นามสกุล หรืออีเมล" value={query}
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
      </label>
      {members === undefined ? (
        <p role="status">กำลังโหลดสมาชิก…</p>
      ) : members === null ? (
        <p role="alert">โหลดสมาชิกไม่สำเร็จ{" "}
          <button type="button" onClick={() => { setMembers(undefined); setAttempt(attempt + 1); }}>
            ลองอีกครั้ง
          </button>
        </p>
      ) : !filtered.length ? (
        <p role="status">ไม่พบสมาชิกในคลินิกนี้ กรุณาตรวจสอบรายชื่อในเมนูจัดการผู้ใช้</p>
      ) : (
        <>
          <ul className="divide-y divide-zinc-200">
            {filtered.slice((page - 1) * pageSize, page * pageSize).map((m, i) => {
              const reason = restriction(m, members);
              return (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="min-w-0 wrap-anywhere">
                    <b>{[m.first_name, m.last_name].filter(Boolean).join(" ") || "ไม่ระบุชื่อ"}</b>
                    {" · "}{thaiRoleName(m.role_id) ?? "ไม่มีบทบาท"}
                    <div>{m.email}</div>
                  </div>
                  {reason ? <small>{reason}</small> : (
                    <button type="button" disabled={pending}
                      onClick={() => choose(m.email!.trim())}>
                      {verified && verified === m.email ? "เลือกแล้ว" : "เลือกอีเมล"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <div className="flex items-center gap-3">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>ก่อนหน้า</button>
              หน้า {page} จาก {pages}
              <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)}>ถัดไป</button>
            </div>
          )}
        </>
      )}
      <label>
        อีเมลแพทย์
        <input name="email" type="email" value={email} readOnly={pending}
          placeholder="เลือกจากรายชื่อ หรือกรอกอีเมลติดต่อโดยไม่เชื่อมบัญชี"
          onChange={(e) => { setEmail(e.target.value); setVerified(""); setError(""); }} />
      </label>
      {pending && (
        <p role="status">
          <input type="hidden" name="checkingAccount" value="1" />
          กำลังตรวจสอบบัญชี…
        </p>
      )}
      {error && <p role="alert">{error} หากบันทึกตอนนี้จะใช้อีเมลติดต่อเท่านั้น</p>}
      {verified && verified === email && (
        <label>
          <input type="checkbox" name="linkAccount" defaultChecked /> เชื่อมบัญชีนี้และกำหนดบทบาทแพทย์ในคลินิกเมื่อบันทึก
        </label>
      )}
    </div>
  );
}
