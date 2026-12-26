"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  days,
  newClinic,
  readClinics,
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

const subscribe = () => () => {};

export default function ClinicManager({
  account,
  name,
}: {
  account: string;
  name: string;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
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
              <small>Super Admin</small>
            </div>
          </div>
        </div>
      </header>
      {hydrated && (
        <Workspace
          key={account}
          storageKey={`mediqueue:clinics:v1:${account}`}
        />
      )}
    </div>
  );
}

function Workspace({ storageKey }: { storageKey: string }) {
  const [initial] = useState(() => {
    try {
      return readClinics(storageKey);
    } catch {
      return null;
    }
  });
  const [clinics, setClinics] = useState(initial ?? []);
  const [draft, setDraft] = useState<Clinic>(() => clinics[0] ?? newClinic());
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const original = clinics.find((c) => c.id === draft.id) ?? newClinic();
  const dirty = JSON.stringify(original) !== JSON.stringify(draft);
  const visible = clinics.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const openDays = draft.hours.filter((h) => h.open).length;

  function change(fields: Partial<Clinic>) {
    setDraft({ ...draft, ...fields });
    setSaved(false);
    setError("");
  }

  function select(clinic: Clinic) {
    if (
      dirty &&
      !window.confirm("ต้องการละทิ้งข้อมูลที่ยังไม่ได้บันทึกหรือไม่?")
    )
      return;
    change(clinic);
    document.getElementById("clinic-name")?.focus();
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const message = validateClinic(draft, clinics);
    if (message) return setError(message);
    const clinic = {
      ...draft,
      name: draft.name.trim(),
      id: draft.id || crypto.randomUUID(),
    };
    const next = draft.id
      ? clinics.map((c) => (c.id === draft.id ? clinic : c))
      : [clinic, ...clinics];
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      return setError(
        "บันทึกไม่ได้ กรุณาตรวจสอบพื้นที่และสิทธิ์จัดเก็บข้อมูลของเบราว์เซอร์",
      );
    }
    setClinics(next);
    setDraft(clinic);
    setQuery("");
    setError("");
    setSaved(true);
  }

  if (!initial)
    return (
      <p role="alert" className="wrap">
        อ่านข้อมูลในแท็บนี้ไม่ได้
        กรุณาตรวจสอบการตั้งค่าเบราว์เซอร์หรือเปิดแท็บใหม่
      </p>
    );

  return (
    <main className="wrap">
      <div className="title">
        <div>
          <h1>Clinic Management</h1>
          <p>จัดการข้อมูลคลินิกและเวลาให้บริการ</p>
        </div>
        <button className="primary" onClick={() => select(newClinic())}>
          <Icon name="plus" />
          สมัครคลินิกใหม่
        </button>
      </div>
      <div className="workspace">
        <aside className="panel">
          <h2>
            คลินิกทั้งหมด <span className="count">{clinics.length}</span>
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
          <div className="list">
            {visible.map((c) => (
              <button
                key={c.id}
                aria-pressed={c.id === draft.id}
                onClick={() => c.id !== draft.id && select(c)}
              >
                <Icon name="clinic" />
                <span>
                  {c.name}
                  <small>{c.type || "ไม่ระบุประเภท"}</small>
                </span>
              </button>
            ))}
            {!visible.length && (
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
        <form className="panel" onSubmit={save}>
          <div className="formTitle">
            <h2>{draft.id ? "แก้ไขคลินิก" : "สมัครคลินิกใหม่"}</h2>
            <span>{dirty ? "ยังไม่ได้บันทึก" : saved ? "บันทึกแล้ว" : ""}</span>
          </div>
          <div className="columns">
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
                  placeholder="เลขที่ ถนน เขต/อำเภอ จังหวัด รหัสไปรษณีย์"
                  value={draft.address}
                  onChange={(e) => change({ address: e.target.value })}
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
              <p>เวลาประเทศไทย (UTC+7)</p>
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
                            onChange={(e) => update({ start: e.target.value })}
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
            </section>
          </div>
          <div role="status" className={error ? "error" : ""}>
            {error || (saved && "บันทึกข้อมูลในแท็บนี้แล้ว")}
          </div>
          <footer>
            <p>
              <Icon name="info" />
              ข้อมูลจะหายเมื่อปิดแท็บนี้
            </p>
            <button
              type="button"
              disabled={!dirty}
              onClick={() => select(original)}
            >
              ยกเลิก
            </button>
            <button
              className="primary"
              disabled={!!draft.id && !dirty}
              type="submit"
            >
              <Icon name="check" />
              {draft.id ? "บันทึกการแก้ไข" : "บันทึกคลินิก"}
            </button>
          </footer>
        </form>
      </div>
    </main>
  );
}
