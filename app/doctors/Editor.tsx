"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { deleteDoctor, saveDoctor } from "./actions";
import {
  fields,
  holidayPayload,
  mobileHint,
  mobilePattern,
  validateHours,
  type Doctor,
  type Shift,
  type Specialty,
} from "./model";
import Hours from "./Hours";

type Props = {
  tenant: number;
  zone?: string;
  back: string;
  doctor?: Doctor;
  options: Specialty[];
  tab: string;
  hours: Shift[] | null;
  holidays:
    | {
        start_at: string;
        end_at: string;
        holiday_type: string;
        reason: string;
      }[]
    | null;
};

export default function Editor({
  tenant,
  zone,
  back,
  doctor,
  options,
  tab,
  hours,
  holidays,
}: Props) {
  const router = useRouter();
  const id = doctor?.id ?? 0;
  const mode = id && (tab === "hours" || tab === "holiday") ? tab : "profile";
  const [shifts, setShifts] = useState<Shift[]>(() =>
    (hours ?? []).map((s) => ({
      day_of_week: s.day_of_week,
      start_time: s.start_time.slice(0, 5),
      end_time: s.end_time.slice(0, 5),
      slot_duration: s.slot_duration,
      is_active: s.is_active,
      breaks: (s.breaks ?? []).map((b) => ({
        start_time: b.start_time.slice(0, 5),
        end_time: b.end_time.slice(0, 5),
        reason: b.reason ?? "",
      })),
    })),
  );
  const prior = doctor?.specialties ?? [];
  const choices = [
    ...options,
    ...prior.filter((s) => !options.some((o) => o.id === s.id)),
  ];
  const [ids, setIds] = useState(prior.map((s) => s.id));
  const [primary, setPrimary] = useState(
    prior.find((s) => s.is_primary)?.id ?? 0,
  );
  const [extra, setExtra] = useState("");
  const [full, setFull] = useState(true);
  const [pending, setPending] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const dayFormat = new Intl.DateTimeFormat("th-TH", {
    timeZone: zone,
    dateStyle: "medium",
    timeStyle: "short",
  });
  function select(next: number[]) {
    setIds(next);
    if (!next.includes(primary)) setPrimary(next[0] ?? 0);
  }
  async function remove() {
    if (!doctor || pending) return;
    const name = `${doctor.first_name} ${doctor.last_name} (${doctor.doctor_code})`;
    if (!confirm(`ยืนยันการลบ ${name} ออกจากคลินิกนี้?`))
      return;
    setPending("delete");
    setError("");
    try {
      const message = await deleteDoctor(tenant, id);
      if (message) return setError(message);
      router.replace(back);
      router.refresh();
    } catch {
      setError("ยังยืนยันการลบไม่ได้ กรุณาตรวจสอบรายชื่อแพทย์ก่อนลองใหม่");
    } finally {
      setPending(null);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    setSaved(false);
    setError("");
    try {
      let body: Record<string, unknown> = {};
      if (mode === "holiday") {
        if (!zone) return setError("ไม่พบเขตเวลาคลินิก");
        body = holidayPayload(data, zone);
      } else if (mode === "hours") {
        if (!hours) return;
        if (
          !shifts.length &&
          hours.length &&
          !confirm("ยืนยันการล้างตารางตรวจทั้งหมดของแพทย์คนนี้?")
        )
          return;
        body = { schedules: shifts };
      } else {
        for (const [key] of fields) {
          if (!data.has(key)) continue;
          const value = String(data.get(key)).trim();
          if (doctor && String(doctor[key] ?? "") === value) continue;
          body[key] =
            key === "consultation_fee" && value ? Number(value) : value || null;
        }
        if (!doctor || data.has("active") !== doctor.is_active)
          body.is_active = data.has("active");
        if (
          !doctor ||
          ids.length !== prior.length ||
          prior.some((s) => !ids.includes(s.id)) ||
          primary !== (prior.find((s) => s.is_primary)?.id ?? 0)
        ) {
          if (!ids.includes(primary))
            return setError("กรุณาเลือกความเชี่ยวชาญหลัก");
          body.specialty_ids = ids;
          body.primary_specialty_id = primary;
        }
        if (!id) body.schedules = shifts;
      }
      if (!id || mode === "hours") {
        const problem = validateHours(shifts);
        if (problem) return setError(problem);
      }
      setPending("save");
      const message = await saveDoctor(tenant, id, mode, body);
      if (message) return setError(message);
      if (mode === "holiday") {
        form.reset();
        setSaved(true);
        router.refresh();
      } else {
        router.push(back);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setPending(null);
    }
  }
  return (
    <>
      {doctor && (
        <>
          <h2>
            {doctor.title} {doctor.first_name} {doctor.last_name} ·{" "}
            {doctor.doctor_code}
          </h2>
          <div className="docBar">
            {[
              ["profile", "ข้อมูลแพทย์"],
              ["hours", "ตารางตรวจและพัก"],
              ["holiday", "วันหยุด"],
            ].map(([key, title]) => (
              <Link
                key={key}
                className={mode === key ? "go" : ""}
                href={back + "&doctor=" + id + "&tab=" + key}
              >
                {title}
              </Link>
            ))}
          </div>
        </>
      )}
      <form onSubmit={submit}>
        <fieldset disabled={!!pending}>
          {mode === "profile" && (
            <>
              <section>
                <h2>{id ? "แก้ไขข้อมูลแพทย์" : "เพิ่มแพทย์"}</h2>
                <div className="docFields">
                  {fields.map(([key, label]) => {
                    if (key === "phone_number")
                      return (
                        <label key={key}>
                          {label}
                          <input
                            name={key}
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel-national"
                            placeholder="0812345678"
                            pattern={mobilePattern.source}
                            title={mobileHint}
                            defaultValue={doctor?.phone_number ?? ""}
                            onInput={({ currentTarget }) => {
                              currentTarget.value = currentTarget.value.replace(/\D/g, "");
                              currentTarget.setCustomValidity(
                                currentTarget.validity.patternMismatch ? mobileHint : "",
                              );
                            }}
                          />
                        </label>
                      );
                    const locked =
                      !!id && ["doctor_code", "license_number"].includes(key);
                    const required = [
                      "doctor_code",
                      "first_name",
                      "last_name",
                    ].includes(key);
                    return (
                      <label key={key}>
                        {label}
                        {required && !locked ? " *" : ""}
                        <input
                          name={key}
                          disabled={locked}
                          required={required}
                          type={
                            key === "consultation_fee"
                              ? "number"
                              : key === "email"
                                ? "email"
                                : key === "profile_image_url"
                                  ? "url"
                                  : "text"
                          }
                          min="0"
                          step="0.01"
                          defaultValue={
                            doctor?.[key] ??
                            (!doctor && key === "consultation_fee" ? 0 : "")
                          }
                        />
                      </label>
                    );
                  })}
                </div>
                <label>
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={doctor?.is_active ?? true}
                  />{" "}
                  เปิดใช้งานแพทย์
                </label>
              </section>
              <section>
                <h2>ความเชี่ยวชาญ</h2>
                <div className="docBar">
                  {choices.map((s) => (
                    <label key={s.id}>
                      <input
                        type="checkbox"
                        checked={ids.includes(s.id)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...ids, s.id]
                              : ids.filter((n) => n !== s.id),
                          )
                        }
                      />{" "}
                      {s.name_th || s.name_en}
                    </label>
                  ))}
                </div>
                {!options.length && (
                  <div className="docBar">
                    <label>
                      ระบุ ID สาขาเมื่อโหลดรายการไม่ได้
                      <input
                        type="number"
                        value={extra}
                        onChange={(e) => setExtra(e.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          +extra > 0 &&
                          Number.isSafeInteger(+extra) &&
                          !ids.includes(+extra)
                        ) {
                          select([...ids, +extra]);
                          setExtra("");
                        }
                      }}
                    >
                      เพิ่มสาขา
                    </button>
                    {ids
                      .filter((n) => !choices.some((c) => c.id === n))
                      .map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => select(ids.filter((x) => x !== n))}
                        >
                          #{n} ×
                        </button>
                      ))}
                  </div>
                )}
                <label>
                  ความเชี่ยวชาญหลัก
                  <select
                    value={primary || ""}
                    onChange={(e) => setPrimary(+e.target.value)}
                    required
                  >
                    <option value="">เลือกสาขา</option>
                    {ids.map((n) => (
                      <option key={n} value={n}>
                        {choices.find((c) => c.id === n)?.name_th ?? "#" + n}
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            </>
          )}
          {(!id || mode === "hours") &&
            (id && !hours ? (
              <p role="alert">
                อ่านตารางเดิมไม่ได้ จึงยังไม่สามารถแทนที่ตารางตรวจได้
              </p>
            ) : (
              <Hours shifts={shifts} set={setShifts} />
            ))}
          {mode === "holiday" && (
            <section>
              <h2>เพิ่มวันหยุด</h2>
              <label>
                <input
                  type="checkbox"
                  name="full"
                  checked={full}
                  onChange={(e) => setFull(e.target.checked)}
                />{" "}
                หยุดเต็มวัน รวมวันสุดท้ายที่เลือก
              </label>
              <div className="docFields">
                <label>
                  เริ่ม
                  <input
                    key={"s" + full}
                    required
                    name="start"
                    type={full ? "date" : "datetime-local"}
                  />
                </label>
                <label>
                  สิ้นสุด
                  <input
                    key={"e" + full}
                    required
                    name="end"
                    type={full ? "date" : "datetime-local"}
                  />
                </label>
                <label>
                  ประเภท
                  <select name="holiday_type">
                    <option value="vacation">ลาพักร้อน</option>
                    <option value="training">อบรม</option>
                  </select>
                </label>
                <label>
                  เหตุผล
                  <input name="reason" />
                </label>
              </div>
              <h3>วันหยุดที่บันทึกไว้</h3>
              {!holidays ? (
                <p>โหลดวันหยุดเดิมไม่ได้</p>
              ) : !holidays.length ? (
                <p>ยังไม่มีวันหยุด</p>
              ) : (
                holidays.map((h, i) => (
                  <p key={i}>
                    {dayFormat.format(new Date(h.start_at))} –{" "}
                    {dayFormat.format(new Date(h.end_at))} ·{" "}
                    {h.reason || h.holiday_type}
                  </p>
                ))
              )}
            </section>
          )}
          {error && <p role="alert">{error}</p>}
          {saved && <p role="status">บันทึกวันหยุดแล้ว</p>}
          <div className="docBar">
            <Link href={back}>กลับรายการ</Link>
            {doctor && mode === "profile" && (
              <button type="button" className="deleteDoctor" onClick={remove}>
                {pending === "delete" ? "กำลังลบ…" : "ลบแพทย์"}
              </button>
            )}
            <button className="go" disabled={mode === "hours" && !hours}>
              {pending === "save"
                ? "กำลังบันทึก…"
                : mode === "holiday"
                  ? "บันทึกวันหยุด"
                  : mode === "hours"
                    ? "บันทึกตารางตรวจ"
                    : "บันทึกข้อมูลแพทย์"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
