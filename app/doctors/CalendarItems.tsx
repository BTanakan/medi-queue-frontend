"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { doctorsKeys } from "@/src/features/doctors/hooks/doctors.keys";
import type { Item } from "@/src/features/doctors/types/doctors.types";
import { calendarRequest } from "@/src/features/doctors/services/doctors.services";
import { days, holidayPayload } from "./model";

type Kind = "schedules" | "breaks" | "holidays";
const labels = { schedules: "ช่วงตรวจ", breaks: "เวลาพัก", holidays: "วันหยุด" };
const types: Record<string, string> = {
  vacation: "ลาพักร้อน", training: "อบรม", personal_leave: "ลากิจ",
  sick_leave: "ลาป่วย", other: "อื่น ๆ",
};

type Props = {
  tenant: number;
  doctor: number;
  writable: boolean;
  zone?: string;
  holidays: boolean;
  items: Item[] | null;
};

type Draft = { kind: Kind; path: string; item?: Item; parent?: Item };

export default function CalendarItems({ tenant, doctor, writable, zone: clinicZone, holidays, items }: Props) {
  const [fallbackZone, setFallbackZone] = useState("Asia/Bangkok");
  const zone = clinicZone || fallbackZone;
  const client = useQueryClient();
  const reload = () => client.invalidateQueries({ queryKey: doctorsKeys.all(tenant) });
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>();
  const [full, setFull] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const kind = holidays ? "holidays" : "schedules";
  const date = new Intl.DateTimeFormat("th-TH", {
    timeZone: zone || "UTC", dateStyle: "medium", timeStyle: "short",
  });
  function local(value?: string) {
    if (!value || !zone) return "";
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(new Date(value)).replace(" ", "T");
  }
  function describe(row: Item) {
    if (row.start_at && row.end_at)
      return date.format(new Date(row.start_at)) + " – " + date.format(new Date(row.end_at));
    const day = row.day_of_week ? "วัน" + days[row.day_of_week - 1] + " " : "";
    return day + row.start_time + " – " + row.end_time;
  }
  function run(task: () => Promise<void>) {
    if (pending || !writable) return;
    setError("");
    setNotice("");
    start(async () => {
      try { await task(); }
      catch { setError("ตรวจสอบผลไม่ได้ กรุณาโหลดข้อมูลใหม่"); }
    });
  }
  function open(target: Kind, row?: Item, parent?: Item) {
    const base = parent ? `schedules/${parent.id}/breaks` : target;
    const path = row ? base + "/" + row.id : base;
    run(async () => {
      let item: Item | undefined;
      if (row || parent) {
        const result = await calendarRequest(tenant, doctor, path, "GET");
        if (!result.data) return setError(result.error ?? "โหลดรายการไม่สำเร็จ");
        if (row) {
          if (result.data?.id !== row.id) return setError("ข้อมูลไม่ตรงกับรายการที่เลือก");
          item = result.data;
        } else if (parent) {
          parent = { ...parent, breaks: result.data.breaks ?? [] };
        }
      }
      setFull(target === "holidays" && !row);
      setDraft({ kind: target, item, path, parent });
      dialog.current?.showModal();
    });
  }
  function remove(target: Kind, row: Item, parent?: Item) {
    const base = parent ? `schedules/${parent.id}/breaks` : target;
    const warning = row.breaks?.length ? " รวมเวลาพักทั้งหมดในช่วงนี้" : "";
    if (!confirm(`ลบ${labels[target]} ${describe(row)}${warning}?`)) return;
    run(async () => {
      const result = await calendarRequest(tenant, doctor, base + "/" + row.id, "DELETE");
      if (result.error) return setError(result.error);
      setNotice("ลบ" + labels[target] + "แล้ว");
      await reload();
    });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || pending) return;
    const data = new FormData(event.currentTarget);
    const start_time = String(data.get("start_time"));
    const end_time = String(data.get("end_time"));
    let body: Record<string, unknown>;
    if (draft.kind === "holidays") {
      if (!zone) return setError("ไม่พบเขตเวลาคลินิก");
      try { body = holidayPayload(data, zone); }
      catch (e) { return setError(e instanceof Error ? e.message : "กรุณาตรวจสอบวันที่"); }
    } else {
      if (start_time >= end_time) return setError("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม");
      body = { start_time, end_time };
      if (draft.kind === "schedules") {
        body.day_of_week = Number(data.get("day_of_week"));
        body.slot_duration = Number(data.get("slot_duration"));
        body.is_active = data.has("is_active");
      } else {
        body.reason = String(data.get("reason") ?? "").trim();
      }
    }
    run(async () => {
      const result = await calendarRequest(tenant, doctor, draft.path, draft.item ? "PATCH" : "POST", body);
      if (result.error) return setError(result.error);
      dialog.current?.close();
      setNotice("บันทึก" + labels[draft.kind] + "แล้ว");
      await reload();
    });
  }
  function controls(target: Kind, row: Item, parent?: Item) {
    return writable && (
      <>
        <button onClick={() => open(target, row, parent)}>แก้ไข{labels[target]}</button>
        <button className="deleteDoctor" onClick={() => remove(target, row, parent)}>ลบ{labels[target]}</button>
      </>
    );
  }
  const current = draft?.item;
  return (
    <section>
      <fieldset disabled={pending}>
        <div className="docBar">
          <h2>{holidays ? "วันหยุด" : "ตารางตรวจและเวลาพัก"}</h2>
          {writable && Array.isArray(items) && <button className="go" onClick={() => open(kind)}>เพิ่ม{labels[kind]}</button>}
        </div>
        {holidays && (clinicZone ? <small>เขตเวลา {zone}</small> : (
          <label>ไม่พบเขตเวลาคลินิก โปรดตรวจสอบเขตเวลาที่ใช้แสดงและบันทึกวันหยุด
            <select value={zone} onChange={(event) => setFallbackZone(event.target.value)}>
              <option>UTC</option>
              {Intl.supportedValuesOf("timeZone").map((tz) => <option key={tz}>{tz}</option>)}
            </select>
          </label>
        ))}
        <p role="status">{pending ? "กำลังดำเนินการ…" : notice}</p>
        {!draft && error && <p role="alert">{error}</p>}
        {!Array.isArray(items) ? (
          <p role="alert">โหลดรายการไม่สำเร็จ <button onClick={() => reload()}>ลองอีกครั้ง</button></p>
        ) : !items.length ? <p>ยังไม่มี{labels[kind]}</p> : items.map((row) => (
          <article className="border-t border-zinc-200 py-4" key={row.id}>
            <div className="docBar">
              <strong>{describe(row)}</strong>
              {!holidays && <span>{row.slot_duration} นาทีต่อคิว · {row.is_active ? "เปิดตรวจ" : "ปิดตรวจ"}</span>}
              {holidays && writable && <span>{types[row.holiday_type ?? ""]} {row.reason}</span>}
              {controls(kind, row)}
            </div>
            {!holidays && (
              <div className="border-l-2 border-zinc-200 pl-4">
                {row.breaks?.map((b) => (
                  <div key={b.id} className="docBar">
                    <span>พัก {describe(b)} {writable && b.reason}</span>
                    {controls("breaks", b, row)}
                  </div>
                ))}
                {writable && <button onClick={() => open("breaks", undefined, row)}>＋ เพิ่มเวลาพัก</button>}
              </div>
            )}
          </article>
        ))}
      </fieldset>
      <dialog ref={dialog} aria-labelledby="calendar-title"
        className="fixed inset-0 m-auto w-[94%] max-w-xl p-6 backdrop:bg-black/40"
        onCancel={(e) => { if (pending) e.preventDefault(); }}
        onClose={() => { setDraft(undefined); setError(""); }}>
        {draft && (
          <form onSubmit={submit}>
            <fieldset disabled={pending} className="grid gap-4">
              <h2 id="calendar-title">{current ? "แก้ไข" : "เพิ่ม"}{labels[draft.kind]}</h2>
              {draft.parent && <p>{describe(draft.parent)} · พัก {draft.parent.breaks?.map(describe).join(", ") || "—"}</p>}
              {draft.kind === "holidays" ? (
                <>
                  <label><input type="checkbox" name="full" checked={full}
                    onChange={(e) => setFull(e.target.checked)} /> เต็มวัน รวมวันสุดท้ายที่เลือก</label>
                  <label>เริ่ม ({zone})
                    <input key={"start" + full} name="start" required type={full ? "date" : "datetime-local"}
                      defaultValue={full ? local(current?.start_at).slice(0, 10) : local(current?.start_at)} />
                  </label>
                  <label>สิ้นสุด ({zone})
                    <input key={"end" + full} name="end" required type={full ? "date" : "datetime-local"}
                      defaultValue={full ? "" : local(current?.end_at)} />
                  </label>
                  <label>ประเภท
                    <select name="holiday_type" defaultValue={current?.holiday_type}>
                      {Object.entries(types).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  {draft.kind === "schedules" && (
                    <>
                      <label>วันตรวจ
                        <select name="day_of_week" defaultValue={current?.day_of_week}>
                          {days.map((day, i) => <option key={day} value={i + 1}>{day}</option>)}
                        </select>
                      </label>
                      <label>นาทีต่อคิว<input name="slot_duration" type="number" min={1} required defaultValue={current?.slot_duration ?? 15} /></label>
                      <label><input name="is_active" type="checkbox" defaultChecked={current?.is_active ?? true} /> เปิดตรวจ</label>
                    </>
                  )}
                  <label>เริ่ม<input required name="start_time" type="time" defaultValue={current?.start_time} /></label>
                  <label>สิ้นสุด<input required name="end_time" type="time" defaultValue={current?.end_time} /></label>
                </>
              )}
              {draft.kind !== "schedules" && <label>เหตุผล<input name="reason" defaultValue={current?.reason ?? ""} /></label>}
              {error && <p role="alert">{error}</p>}
              <div className="docBar">
                <button type="button" onClick={() => dialog.current?.close()}>ยกเลิก</button>
                <button className="go">{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
              </div>
            </fieldset>
          </form>
        )}
      </dialog>
    </section>
  );
}
