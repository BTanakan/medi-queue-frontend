import Link from "next/link";
import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { auth0 } from "@/src/lib/auth0";
import { backendRequest } from "@/src/lib/backend-me";
import { managementClinics } from "@/src/lib/clinic-memberships";
import type { Doctor, Specialty } from "./model";
import CalendarItems from "./CalendarItems";
import Editor from "./Editor";
import DoctorAccount from "./DoctorAccount";
import "./doctors.css";

export const metadata = { title: "Doctor Management | MediQueue" };
type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
async function get(path: string) {
  try {
    const r = await backendRequest(path);
    if (!r.ok) return null;
    const body = await r.json();
    return body?.data ?? body;
  } catch {
    return null;
  }
}

async function Content({ searchParams }: Props) {
  const session = await auth0.getSession();
  if (!session?.user?.sub)
    redirect("/auth/login?returnTo=%2Fdoctors");
  const q = await searchParams;
  const param = (key: string) =>
    typeof q[key] === "string" ? (q[key] as string) : "";
  const clinics = await managementClinics(session.user.sub).catch(() => null);
  if (clinics === false) redirect("/");
  if (!clinics)
    return <p role="alert">โหลดข้อมูลคลินิกไม่สำเร็จ กรุณาลองใหม่</p>;
  if (!clinics.length) return <p>ยังไม่มีคลินิกที่คุณมีสิทธิ์จัดการ</p>;
  if (!q.tenant_id) redirect("/doctors?tenant_id=" + clinics[0].id);
  const clinic = clinics.find((c) => String(c.id) === q.tenant_id);
  if (!clinic) notFound();
  const tenant = clinic.id,
    root = "/tenants/" + tenant,
    base = root + "/doctors";
  const url = "/doctors?tenant_id=" + tenant;
  const page = Math.max(1, parseInt(param("page")) || 1);
  const filters = new URLSearchParams({ page: String(page), limit: "10" });
  for (const key of ["search", "specialty_id", "is_active"])
    if (param(key)) filters.set(key, param(key));
  const doctor = param("doctor"),
    id = Number(doctor);
  if (doctor && doctor !== "new" && (!Number.isSafeInteger(id) || id < 1))
    notFound();
  const admin = clinic.role === 2;
  const tab = param("tab");
  if (!admin && (doctor === "new" || tab === "account")) notFound();
  const search = param("accountSearch").trim();
  const accountPage = Math.max(1, parseInt(param("accountPage"), 10) || 1);
  const candidateQuery = new URLSearchParams({
    search, page: String(accountPage), limit: "10",
  });
  const path = doctor && doctor !== "new" ? base + "/" + id : null;
  const [info, catalog, result, record, schedules, holidays, account, candidates] = await Promise.all([
    admin && !clinic.timezone ? get(root) : null,
    get("/specialties"),
    doctor
      ? null
      : backendRequest(base + "?" + filters)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
    path ? get(path) : null,
    path && (tab === "hours" || tab === "week") ? get(path + "/schedules") : null,
    path && tab === "holiday" ? get(path + "/holidays") : null,
    path && tab === "account"
      ? backendRequest(path + "/account").then(async (r) =>
          r.ok ? (await r.json()).data : r.status === 404 ? null : undefined,
        ).catch(() => undefined)
      : undefined,
    path && tab === "account"
      ? backendRequest(base + "/account-candidates?" + candidateQuery)
          .then((r) => r.ok ? r.json() : null).catch(() => null)
      : null,
  ]);
  const zone = clinic.timezone || info?.timezone;
  const options = catalog?.specialties ?? catalog;
  const specialties: Specialty[] = Array.isArray(options) ? options : [];
  const list: Doctor[] = Array.isArray(result?.data) ? result.data : [];
  const count = result?.pagination?.total_pages || 1;
  const paging = (n: number) =>
    url +
    "&" +
    new URLSearchParams({ ...Object.fromEntries(filters), page: String(n) });
  const back = param("page") ? paging(page) : url;
  if (!doctor && result?.pagination && page > count) redirect(paging(count));
  let editor;
  if (doctor) {
    const writable = admin || (clinic.role === 4 && record?.is_owner === true);
    if (!writable && tab === "week") notFound();
    const hours = schedules?.schedules ?? schedules;
    const rows = holidays?.holidays ?? holidays;
    editor = path && (record?.id !== id || record.tenant_id !== tenant) ? (
      <p role="alert">
        โหลดรายละเอียดแพทย์ไม่ได้ กรุณาตรวจสอบ API รายละเอียดแพทย์
      </p>
    ) : (
      <Editor
        key={tenant + "-" + doctor + tab}
        tenant={tenant}
        admin={admin}
        writable={writable}
        back={back}
        doctor={record ?? undefined}
        options={specialties}
        tab={tab}
        panel={path && (tab === "hours" || tab === "holiday") ? (
          <CalendarItems
            tenant={tenant}
            doctor={id}
            writable={writable}
            zone={zone}
            holidays={tab === "holiday"}
            items={tab === "holiday" ? rows : hours}
          />
        ) : path && tab === "account" ? (
          <DoctorAccount
            tenant={tenant}
            doctor={record}
            account={account}
            candidates={candidates}
            search={search}
            page={accountPage}
            url={back + "&doctor=" + id + "&tab=account"}
          />
        ) : null}
        hours={Array.isArray(hours) ? hours : null}
      />
    );
  }
  return (
    <>
      <div className="docTitle">
        <div>
          <b>MEDIQUEUE / {clinic.name}</b>
          <h1>Doctor Management</h1>
          <p>จัดการแพทย์และตารางตรวจ {zone && " · " + zone}</p>
        </div>
        {doctor ? (
          <Link href={back}>← รายชื่อแพทย์</Link>
        ) : admin ? (
          <Link className="go" href={url + "&doctor=new"}>
            ＋ เพิ่มแพทย์
          </Link>
        ) : null}
      </div>
      {doctor ? (
        editor
      ) : (
        <>
          <form className="filters" key={filters.toString() + tenant}>
            <label>
              คลินิก
              <select name="tenant_id" defaultValue={tenant}>
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              ค้นหาแพทย์
              <input
                name="search"
                defaultValue={param("search")}
                placeholder="ชื่อหรือรหัสแพทย์"
              />
            </label>
            <label>
              ความเชี่ยวชาญ
              {specialties.length ? (
                <select
                  name="specialty_id"
                  defaultValue={param("specialty_id")}
                >
                  <option value="">ทั้งหมด</option>
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name_th}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name="specialty_id"
                  type="number"
                  min="1"
                  placeholder="รหัสสาขา"
                  defaultValue={param("specialty_id")}
                />
              )}
            </label>
            <label>
              สถานะ
              <select name="is_active" defaultValue={param("is_active")}>
                <option value="">ทั้งหมด</option>
                <option value="true">เปิดใช้งาน</option>
                <option value="false">ปิดใช้งาน</option>
              </select>
            </label>
            <button className="go">ค้นหา</button>
            <Link href={url}>ล้างตัวกรอง</Link>
          </form>
          <section>
            <h2>
              รายชื่อแพทย์{" "}
              {result?.pagination && "· " + result.pagination.total}
            </h2>
            {!Array.isArray(result?.data) ? (
              <p role="alert">
                โหลดรายชื่อแพทย์ไม่ได้ กรุณาตรวจสอบการเชื่อมต่อ API
              </p>
            ) : !list.length ? (
              <p>ไม่พบรายชื่อแพทย์</p>
            ) : (
              list.map((d) => (
                <div className="doctorRow" key={d.id}>
                  <div>
                    <strong>
                      {d.title} {d.first_name} {d.last_name}
                    </strong>
                    <small>
                      {d.doctor_code} ·{" "}
                      {d.is_account_linked
                        ? "เชื่อมบัญชีแล้ว"
                        : "ยังไม่เชื่อมบัญชี"}
                    </small>
                  </div>
                  <div>
                    {d.specialties
                      ?.map((s) => s.name_th + (s.is_primary ? " (หลัก)" : ""))
                      .join(", ")}
                    <small>{d.phone_number}</small>
                  </div>
                  <span>{d.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}</span>
                  <Link href={paging(page) + "&doctor=" + d.id}>{admin || d.is_owner ? "จัดการ" : "ดูข้อมูล"} ↗</Link>
                </div>
              ))
            )}
            <div className="docBar">
              {page > 1 && <Link href={paging(page - 1)}>← ก่อนหน้า</Link>} หน้า{" "}
              {page} / {count}{" "}
              {page < count && <Link href={paging(page + 1)}>ถัดไป →</Link>}
            </div>
          </section>
        </>
      )}
    </>
  );
}
export default function Doctors(props: Props) {
  return (
    <div className="doctors" lang="th">
      <header>
        <nav>
          <Link href="/">
            MEDI<span>QUEUE</span>+
          </Link>
          <Link href="/">← เมนูหลัก</Link>
        </nav>
      </header>
      <main>
        <Suspense fallback={<p>กำลังโหลดข้อมูลแพทย์…</p>}>
          <Content {...props} />
        </Suspense>
      </main>
    </div>
  );
}
