"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { doctorsKeys } from "@/src/features/doctors/hooks/doctors.keys";
import { useRouter } from "next/navigation";
import { thaiRoleName } from "@/src/lib/roles";
import { changeDoctorAccount } from "@/src/features/doctors/services/doctors.services";
import type { Account, Doctor, Member, Page } from "@/src/features/doctors/types/doctors.types";

type Props = {
  tenant: number;
  doctor: Doctor;
  account?: Account | null;
  candidates: Page<Member> | null;
  search: string;
  page: number;
  url: string;
};

function describe(member: Member) {
  return [
    [member.first_name, member.last_name].filter(Boolean).join(" "),
    member.email,
    thaiRoleName(member.role_id) ?? member.role_name,
  ].filter(Boolean).join(" · ");
}

export default function DoctorAccount({
  tenant, doctor, account, candidates, search, page, url,
}: Props) {
  const router = useRouter();
  const client = useQueryClient();
  const reload = () => client.invalidateQueries({ queryKey: doctorsKeys.all(tenant) });
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pages = candidates?.pagination?.total_pages ?? 0;
  const members = candidates?.data ?? [];
  const action = account ? "เปลี่ยนบัญชี" : "เชื่อมบัญชี";
  const warning = "หากบัญชีเดิมยังมีบทบาทแพทย์ ระบบจะระงับสมาชิกเดิมในคลินิกนี้";

  function navigate(query: string, next: number) {
    const params = new URLSearchParams({ accountSearch: query, accountPage: String(next) });
    setError("");
    setNotice("");
    start(() => router.replace(url + "&" + params, { scroll: false }));
  }

  function refresh() {
    setError("");
    setNotice("");
    start(() => reload());
  }

  function save(email?: string) {
    if (pending || (!email && !account)) return;
    const label = email ? action : "ยกเลิกการเชื่อมบัญชี";
    const message = [
      `ยืนยันการ${label}ของ ${doctor.first_name} ${doctor.last_name}?`,
      account && `บัญชีเดิม: ${account.email ?? describe(account)}`,
      email && `บัญชีใหม่: ${email} จะได้รับบทบาทแพทย์ในคลินิกนี้`,
      account && warning,
    ].filter(Boolean).join("\n");
    if (!window.confirm(message)) return;
    setError("");
    setNotice("");
    start(async () => {
      try {
        const result = await changeDoctorAccount(
          tenant, doctor.id, email ? (account ? "PATCH" : "POST") : "DELETE", email,
        );
        if (result) return setError(result);
        setNotice(label + "เรียบร้อยแล้ว");
        await reload();
      } catch {
        setError("ไม่สามารถยืนยันผลได้ กรุณาโหลดข้อมูลใหม่");
      }
    });
  }

  if (account === undefined || (account ? account.doctor_id !== doctor.id : doctor.is_account_linked)) {
    return (
      <section role="alert">
        ตรวจสอบบัญชีที่เชื่อมไม่ได้{" "}
        <button disabled={pending} onClick={refresh}>โหลดข้อมูลใหม่</button>
      </section>
    );
  }

  return (
    <fieldset disabled={pending} aria-busy={pending}>
      <section>
        <h2>บัญชีที่เชื่อมอยู่</h2>
        {account ? (
          <>
            <p className="wrap-anywhere">{describe(account)} · {account.is_active ? "ใช้งาน" : "ระงับแล้ว"}</p>
            <div className="docBar">
              <button className="deleteDoctor" onClick={() => save()}>ยกเลิกการเชื่อมบัญชี</button>
            </div>
            <p>{warning}</p>
          </>
        ) : <p>ยังไม่ได้เชื่อมบัญชีผู้ใช้</p>}
        <p role="status" className="text-green-800">{pending ? "กำลังดำเนินการ…" : notice}</p>
        {error && <div role="alert" className="text-red-700">{error} <button onClick={refresh}>โหลดข้อมูลใหม่</button></div>}
      </section>
      <section>
        <h2>{action}</h2>
        <form className="filters" key={search} onSubmit={(event) => {
          event.preventDefault();
          navigate(String(new FormData(event.currentTarget).get("search")).trim(), 1);
        }}>
          <label>ค้นหาสมาชิกในคลินิก
            <input name="search" defaultValue={search} placeholder="ชื่อ นามสกุล หรืออีเมล" />
          </label>
          <button>ค้นหา</button>
          {search && <button type="button" onClick={() => navigate("", 1)}>ล้างคำค้น</button>}
        </form>
        {!candidates?.pagination ? (
          <p role="alert">โหลดรายชื่อไม่สำเร็จ <button onClick={refresh}>ลองอีกครั้ง</button></p>
        ) : (
          <>
            {members.length ? (
              <form key={JSON.stringify([search, page, account?.email, members])} onSubmit={(event) => {
                event.preventDefault();
                const email = new FormData(event.currentTarget).get("email");
                if (typeof email === "string" && email) save(email);
              }}>
                <label>สมาชิกที่เชื่อมได้ ({candidates.pagination.total} บัญชี)
                  <select name="email" required defaultValue="">
                    <option disabled value="">เลือกบัญชีสมาชิก</option>
                    {members.map((m) => m.email && (
                      <option key={m.email} value={m.email}>{describe(m)}</option>
                    ))}
                  </select>
                </label>
                <div className="docBar">
                  <button className="go">{action}</button>
                  <small>บัญชีที่เลือกจะได้รับบทบาทแพทย์ในคลินิกนี้โดยอัตโนมัติ</small>
                </div>
              </form>
            ) : <p>ไม่พบสมาชิกที่เชื่อมได้ในหน้านี้</p>}
            {(pages > 1 || page > 1) && (
              <div className="docBar">
                <button disabled={page <= 1} onClick={() => navigate(search, Math.max(1, Math.min(page - 1, pages)))}>← ก่อนหน้า</button>
                หน้า {page} จาก {pages}
                <button disabled={page >= pages} onClick={() => navigate(search, page + 1)}>ถัดไป →</button>
              </div>
            )}
          </>
        )}
      </section>
    </fieldset>
  );
}
