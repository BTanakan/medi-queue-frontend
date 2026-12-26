"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { createClinic, getClinic, updateClinic, deleteClinic } from "./actions";
import Link from "next/link";
import {
  clinicPatch,
  days,
  newClinic,
  type Summary,
  validateClinic,
  type Clinic,
} from "./clinic";

const icons = {
  plus: "M12 5v14M5 12h14",
  clinic:
    "M3 21h18M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M10 21v-5h4v5M12 6v6M9 9h6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",
  check: "M4 12l5 5L20 6",
  back: "M10 6l-6 6 6 6M4 12h16",
  copy: "M9 9h11v12H9zM15 6V3H4v12h2",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5M12 7v.2",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

export default function ClinicManager({
  initial,
  superAdmin,
  name,
}: {
  initial: Summary[] | null;
  name: string;
  superAdmin: boolean;
}) {
  return (
    <div className="mq" lang="th">
      <header>
        <div className="wrap bar">
          <Link href="/" className="brand">
            <span>
              <Icon name="plus" />
            </span>
            MediQueue
          </Link>
          <Link href="/" className="home">
            <Icon name="back" />
            หน้าหลัก
          </Link>
          <div className="account">
            <b>{name.slice(0, 1).toUpperCase()}</b>
            <div>
              <strong>{name}</strong>
              <small>{superAdmin ? "Super Admin" : "Clinic Admin"}</small>
            </div>
          </div>
        </div>
      </header>
      <Workspace initial={initial} superAdmin={superAdmin} />
    </div>
  );
}

function Workspace({
  initial,
  superAdmin,
}: {
  initial: Summary[] | null;
  superAdmin: boolean;
}) {
  const [clinics, setClinics] = useState(initial ?? []);
  const [draft, setDraft] = useState<Clinic>(newClinic);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [original, setOriginal] = useState<Clinic>(newClinic);
  const dialog = useRef<HTMLDialogElement>(null);
  const existing = draft.id !== 0;
  const dirty = existing
    ? Object.keys(clinicPatch(original, draft)).length > 0
    : JSON.stringify(original) !== JSON.stringify(draft);
  const visible = clinics.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const openDays = draft.hours.filter((h) => h.open).length;

  function change(fields: Partial<Clinic>) {
    setDraft({ ...draft, ...fields });
    setNotice("");
    setError("");
  }

  function load(clinic: Clinic, message = "") {
    setDraft(clinic);
    setOriginal(clinic);
    setNotice(message);
    setError("");
  }

  function remove() {
    if (!superAdmin || pending || !existing) return;
    dialog.current?.close();
    startTransition(async () => {
      try {
        const result = await deleteClinic(original.id);
        if (!("deleted" in result))
          return setError(result.error ?? "ลบคลินิกไม่สำเร็จ");
        setClinics((current) => current.filter((c) => c.id !== original.id));
        setQuery("");
        load(newClinic(), `ลบคลินิก “${original.name}” แล้ว`);
      } catch {
        setError("ยังยืนยันผลการลบไม่ได้ กรุณารีเฟรชรายการ");
      }
    });
  }

  function select(id = 0) {
    if (
      pending ||
      (dirty &&
        !window.confirm("ต้องการละทิ้งข้อมูลที่ยังไม่ได้บันทึกหรือไม่?"))
    )
      return;
    if (!id) {
      load(newClinic());
      requestAnimationFrame(() =>
        document.getElementById("clinic-name")?.focus(),
      );
      return;
    }
    startTransition(async () => {
      try {
        const result = await getClinic(id);
        if (result.clinic) load(result.clinic);
        else setError(result.error ?? "โหลดข้อมูลคลินิกไม่สำเร็จ");
      } catch {
        setError("โหลดข้อมูลคลินิกไม่สำเร็จ");
      }
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (pending || (existing ? !dirty : !superAdmin)) return;
    const message = validateClinic(draft, clinics);
    if (message) return setError(message);
    setError("");
    startTransition(async () => {
      try {
        const result = existing
          ? await updateClinic(original, draft)
          : await createClinic(draft);
        const clinic = result.clinic;
        if (!clinic) return setError(result.error ?? "บันทึกไม่สำเร็จ");
        const summary = { id: clinic.id, name: clinic.name };
        setClinics((current) =>
          existing
            ? current.map((c) => (c.id === clinic.id ? summary : c))
            : [summary, ...current],
        );
        load(clinic, existing ? "บันทึกการแก้ไขแล้ว" : "สมัครคลินิกสำเร็จ");
        setQuery("");
      } catch {
        setError("ยังยืนยันผลไม่ได้ กรุณาตรวจสอบรายการคลินิกก่อนลองใหม่");
      }
    });
  }

  return (
    <main className="wrap">
      <div className="title">
        <div>
          <h1>Clinic Management</h1>
          <p>จัดการข้อมูลคลินิกและเวลาให้บริการ</p>
        </div>
        {superAdmin && (
          <button
            className="primary"
            disabled={pending}
            onClick={() => select()}
          >
            <Icon name="plus" />
            สมัครคลินิกใหม่
          </button>
        )}
      </div>
      <div className="workspace">
        <aside className="panel">
          <h2>
            คลินิกที่ดูแล <span className="count">{clinics.length}</span>
          </h2>
          <label className="search">
            <Icon name="search" />
            <input
              type="search"
              aria-label="ค้นหาคลินิก"
              placeholder="ค้นหาคลินิก"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {!initial && <p role="alert">โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้า</p>}
          <div className="list">
            {visible.map((c) => (
              <button
                key={c.id}
                aria-pressed={c.id === draft.id}
                disabled={pending}
                onClick={() => c.id !== draft.id && select(c.id)}
              >
                <Icon name="clinic" />
                <span>{c.name}</span>
              </button>
            ))}
            {initial && !visible.length && (
              <div className="empty">
                <svg viewBox="0 0 140 100" width="135" aria-hidden="true">
                  <circle cx="70" cy="52" r="45" fill="#e5f6f1" />
                  <g
                    fill="#fff"
                    stroke="#298679"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  >
                    <path d="M16 87h108M39 87V39h62v48M35 39l6-15h58l6 15v4H35z" />
                    <path
                      fill="#acdfd3"
                      d="M58 87V60h24v27M70 60v27M44 54h8v12h-8zM88 54h8v12h-8z"
                    />
                    <circle cx="70" cy="27" r="15" />
                    <path strokeWidth="5" d="M70 19v16M62 27h16" />
                    <path
                      fill="#92d1b9"
                      d="M29 87V72c-16-2-9-22-4-15 4-13 15 9 4 15M111 87V73c-12-9 1-26 4-14 8-3 8 14-4 14"
                    />
                  </g>
                </svg>
                <strong>
                  {clinics.length ? "ไม่พบคลินิก" : "ยังไม่มีคลินิก"}
                </strong>
                <p>
                  {clinics.length
                    ? "ลองค้นหาด้วยชื่ออื่น"
                    : "กรอกข้อมูลเพื่อสมัครคลินิกแรก"}
                </p>
              </div>
            )}
          </div>
        </aside>
        {!superAdmin && !existing ? (
          <div className="panel empty" role="status">
            <h3 className="justify-center">คลินิกที่ดูแล</h3>
            <p>
              {pending
                ? "กำลังโหลด…"
                : error || "เลือกคลินิกจากรายการเพื่อดูและแก้ไขข้อมูล"}
            </p>
          </div>
        ) : (
          <form className="panel" onSubmit={save}>
            <div
              className={error ? "feedback error" : "feedback"}
              role="status"
            >
              {pending ? "กำลังดำเนินการ…" : error || notice}
            </div>
            <div className="formTitle">
              <h2>{existing ? "แก้ไขข้อมูลคลินิก" : "สมัครคลินิกใหม่"}</h2>
              <span>
                {dirty
                  ? "ยังไม่ได้บันทึก"
                  : existing
                    ? draft.active
                      ? "เปิดใช้งาน"
                      : "ปิดใช้งาน"
                    : ""}
              </span>
            </div>
            <fieldset disabled={pending} className="columns">
              <section>
                <h3>
                  <Icon name="clinic" />
                  ข้อมูลพื้นฐาน
                </h3>
                <label>
                  ชื่อคลินิก <em>*</em>
                  <input
                    id="clinic-name"
                    required
                    maxLength={120}
                    placeholder="เช่น คลินิกสุขใจ"
                    value={draft.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
                <label>
                  ประเภทคลินิก
                  <input
                    list="types"
                    placeholder="เลือกหรือพิมพ์ประเภท"
                    maxLength={80}
                    disabled={existing}
                    value={draft.type}
                    onChange={(e) => change({ type: e.target.value })}
                  />
                </label>
                <datalist id="types">
                  {[
                    "เวชกรรมทั่วไป",
                    "ทันตกรรม",
                    "กายภาพบำบัด",
                    "ผิวหนัง",
                    "สหคลินิก",
                  ].map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <label>
                  เบอร์โทรศัพท์
                  <input
                    type="tel"
                    maxLength={30}
                    placeholder="02 000 0000"
                    value={draft.phone}
                    onChange={(e) => change({ phone: e.target.value })}
                  />
                </label>
                <label>
                  อีเมล
                  <input
                    type="email"
                    maxLength={254}
                    placeholder="clinic@example.com"
                    value={draft.email}
                    onChange={(e) => change({ email: e.target.value })}
                  />
                </label>
                <label>
                  ที่อยู่
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="เลขที่ หมู่ ซอย ถนน"
                    value={draft.address}
                    onChange={(e) => change({ address: e.target.value })}
                  />
                </label>
                <label>
                  ตำบล / แขวง
                  <input
                    value={draft.subdistrict}
                    onChange={(e) => change({ subdistrict: e.target.value })}
                  />
                </label>
                <label>
                  อำเภอ / เขต
                  <input
                    value={draft.district}
                    onChange={(e) => change({ district: e.target.value })}
                  />
                </label>
                <label>
                  จังหวัด
                  <input
                    value={draft.province}
                    onChange={(e) => change({ province: e.target.value })}
                  />
                </label>
                <label>
                  รหัสไปรษณีย์
                  <input
                    inputMode="numeric"
                    pattern="[0-9]{5}"
                    maxLength={5}
                    value={draft.postalCode}
                    onChange={(e) => change({ postalCode: e.target.value })}
                  />
                </label>
                <label>
                  หมายเหตุ
                  <input
                    maxLength={250}
                    placeholder="ข้อมูลเพิ่มเติม (ถ้ามี)"
                    value={draft.note}
                    onChange={(e) => change({ note: e.target.value })}
                  />
                </label>
              </section>
              <section>
                <h3>
                  <Icon name="clock" />
                  เวลาเปิด–ปิด <small>เปิด {openDays} วัน/สัปดาห์</small>
                </h3>
                <p>
                  {draft.timezone === "Asia/Bangkok"
                    ? "เวลาประเทศไทย (UTC+7)"
                    : draft.timezone}
                </p>
                <div className="hours">
                  {draft.hours.map((hour, i) => {
                    const update = (fields: Partial<typeof hour>) =>
                      change({
                        hours: draft.hours.map((h, j) =>
                          i === j ? { ...h, ...fields } : h,
                        ),
                      });
                    return (
                      <div className="day" key={days[i]}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={hour.open}
                          onClick={() => update({ open: !hour.open })}
                        >
                          <i />
                          {days[i]}
                        </button>
                        {hour.open ? (
                          <>
                            <input
                              type="time"
                              required
                              aria-label={`เวลาเปิดวัน${days[i]}`}
                              value={hour.start}
                              onChange={(e) =>
                                update({ start: e.target.value })
                              }
                            />
                            <span>–</span>
                            <input
                              type="time"
                              required
                              aria-label={`เวลาปิดวัน${days[i]}`}
                              value={hour.end}
                              onChange={(e) => update({ end: e.target.value })}
                            />
                          </>
                        ) : (
                          <span className="closed">ปิดทำการ</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  className="copy"
                  type="button"
                  disabled={!draft.hours[0].open || openDays < 2}
                  onClick={() =>
                    change({
                      hours: draft.hours.map((h) =>
                        h.open ? { ...draft.hours[0] } : h,
                      ),
                    })
                  }
                >
                  <Icon name="copy" />
                  ใช้เวลาวันจันทร์กับทุกวันที่เปิด
                </button>
                <h3 style={{ marginTop: 20 }}>ข้อมูลเพิ่มเติม</h3>
                <label>
                  รหัสคลินิก
                  <input
                    placeholder="CLN-001"
                    disabled={existing}
                    value={draft.code}
                    onChange={(e) => change({ code: e.target.value })}
                  />
                </label>
                <label>
                  เลขใบอนุญาต
                  <input
                    disabled={existing}
                    value={draft.license}
                    onChange={(e) => change({ license: e.target.value })}
                  />
                </label>
                <label>
                  รายละเอียดคลินิก
                  <input
                    value={draft.description}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                </label>
                <label>
                  URL โลโก้
                  <input
                    type="url"
                    pattern="https?://.+"
                    placeholder="https://"
                    value={draft.logo}
                    onChange={(e) => change({ logo: e.target.value })}
                  />
                </label>
                <div className="flex gap-3">
                  <label className="flex-1">
                    ละติจูด
                    <input
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      value={draft.latitude}
                      onChange={(e) => change({ latitude: e.target.value })}
                    />
                  </label>
                  <label className="flex-1">
                    ลองจิจูด
                    <input
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      value={draft.longitude}
                      onChange={(e) => change({ longitude: e.target.value })}
                    />
                  </label>
                </div>
                <button
                  className="mt-5"
                  type="button"
                  role="switch"
                  disabled={!superAdmin}
                  aria-checked={draft.active}
                  onClick={() => change({ active: !draft.active })}
                >
                  <i />
                  เปิดใช้งานคลินิก
                </button>
              </section>
            </fieldset>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <footer>
              {existing && superAdmin ? (
                <button
                  className="danger"
                  type="button"
                  disabled={pending}
                  onClick={() => dialog.current?.showModal()}
                >
                  ลบคลินิก
                </button>
              ) : (
                <p>
                  <Icon name="info" />
                  {existing
                    ? "แก้ไขได้เฉพาะช่องที่เปิดให้กรอก"
                    : "ตรวจสอบข้อมูลก่อนสมัครคลินิก"}
                </p>
              )}
              <button
                className="cancel"
                type="button"
                disabled={pending || !dirty}
                onClick={() => load(original)}
              >
                ยกเลิก
              </button>
              <button
                className="primary"
                disabled={pending || (existing && !dirty)}
                type="submit"
              >
                <Icon name="check" />
                {pending
                  ? "กำลังดำเนินการ…"
                  : existing
                    ? "บันทึกการแก้ไข"
                    : "บันทึกคลินิก"}
              </button>
            </footer>
          </form>
        )}
        {superAdmin && existing && (
          <dialog ref={dialog} aria-labelledby="delete-title">
            <h2 id="delete-title">ยืนยันการลบคลินิก</h2>
            <p>
              คลินิก “{original.name}” จะถูกปิดใช้งานและนำออกจากรายการ
              ข้อมูลยังคงอยู่ในฐานข้อมูล
            </p>
            {dirty && <p>การแก้ไขที่ยังไม่ได้บันทึกจะถูกละทิ้ง</p>}
            <div className="flex justify-end gap-4 mt-6">
              <button type="button" onClick={() => dialog.current?.close()}>
                ยกเลิก
              </button>
              <button
                className="confirmDelete"
                type="button"
                onClick={remove}
                disabled={pending}
              >
                ยืนยันการลบ
              </button>
            </div>
          </dialog>
        )}
      </div>
    </main>
  );
}
