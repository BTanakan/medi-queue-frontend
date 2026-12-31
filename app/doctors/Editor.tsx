"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCreateDoctor } from "@/src/features/doctors/hooks/use-create-doctor";
import { usePatchDoctor } from "@/src/features/doctors/hooks/use-patch-doctor";
import { useDeleteDoctor } from "@/src/features/doctors/hooks/use-delete-doctor";
import { saveError } from "@/src/features/doctors/services/doctors.services";
import {
  fields,
  mobileHint,
  mobilePattern,
  validateHours,
  type Doctor,
  type Shift,
  type Specialty,
} from "./model";
import Hours from "./Hours";
import NewDoctorEmail from "./NewDoctorEmail";

type Props = {
  tenant: number;
  admin: boolean;
  writable: boolean;
  back: string;
  doctor?: Doctor;
  options: Specialty[];
  tab: string;
  panel: React.ReactNode;
  hours: Shift[] | null;
};

export default function Editor({
  tenant,
  admin,
  writable,
  back,
  doctor,
  options,
  tab,
  panel,
  hours,
}: Props) {
  const router = useRouter();
  const id = doctor?.id ?? 0;
  const create = useCreateDoctor(tenant);
  const update = usePatchDoctor(tenant, id);
  const deletion = useDeleteDoctor(tenant, id);
  const mode = id && tab === "week" ? "hours" : "profile";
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
  const [pending, setPending] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ createdId: number | null; error: string }>();
  function select(next: number[]) {
    setIds(next);
    if (!next.includes(primary)) setPrimary(next[0] ?? 0);
  }
  async function remove() {
    if (!doctor || pending) return;
    const name = `${doctor.first_name} ${doctor.last_name} (${doctor.doctor_code})`;
    if (!confirm(`ยืนยันการลบ ${name} ออกจากรายชื่อแพทย์? ระบบจะยกเลิกการเชื่อมบัญชีและระงับสมาชิกที่ยังมีบทบาทแพทย์ โดยเก็บประวัติไว้`))
      return;
    setPending("delete");
    setError("");
    try {
      await deletion.mutateAsync();
      router.replace(back);
    } catch (error) {
      setError(error instanceof Error ? error.message : "ยังยืนยันการลบไม่ได้ กรุณาตรวจสอบรายชื่อแพทย์ก่อนลองใหม่");
    } finally {
      setPending(null);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || created) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.has("checkingAccount")) return setError("กรุณารอให้ตรวจสอบบัญชีเสร็จก่อนบันทึก");
    setError("");
    try {
      let body: Record<string, unknown> = {};
      if (mode === "hours") {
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
        if (admin && (!doctor || data.has("active") !== doctor.is_active))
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
      const link = !id && data.has("linkAccount");
      if (link && !confirm(`เพิ่มแพทย์และเชื่อมบัญชี ${body.email} พร้อมกำหนดบทบาทแพทย์ในคลินิกนี้?`)) return;
      if (id) {
        await update.mutateAsync({ body, hours: mode === "hours" });
      } else {
        const result = await create.mutateAsync({ body, link });
        if (result) return setCreated(result);
      }
      router.push(back);
    } catch (err) {
      setError(saveError(err));
    } finally {
      setPending(null);
    }
  }
  if (created) {
    return (
      <section>
        <h2>{created.error ? "เพิ่มแพทย์แล้ว" : "เพิ่มแพทย์และเชื่อมบัญชีเรียบร้อยแล้ว"}</h2>
        {created.error && <p role="alert">ยังยืนยันการเชื่อมบัญชีไม่ได้ · {created.error}</p>}
        <div className="docBar">
          {created.createdId && (
            <Link className="go" href={back + "&doctor=" + created.createdId + "&tab=account"}>
              ตรวจสอบบัญชีแพทย์
            </Link>
          )}
          <Link href={back}>กลับรายชื่อแพทย์</Link>
        </div>
      </section>
    );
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
              ["week", "แก้ไขทั้งสัปดาห์"],
              ["account", "บัญชีผู้ใช้"],
            ].filter(([key]) => (key !== "account" || admin) && (key !== "week" || writable)).map(([key, title]) => (
              <Link
                key={key}
                className={(tab || "profile") === key ? "go" : ""}
                href={back + "&doctor=" + id + "&tab=" + key}
              >
                {title}
              </Link>
            ))}
          </div>
        </>
      )}
      {panel ?? <form onSubmit={submit}>
        <fieldset disabled={!!pending || !writable}>
          {mode === "profile" && (
            <>
              <section>
                <h2>{!writable ? "ข้อมูลแพทย์" : id ? "แก้ไขข้อมูลแพทย์" : "เพิ่มแพทย์"}</h2>
                <div className="docFields">
                  {fields.map(([key, label]) => {
                    if (!id && key === "email")
                      return <NewDoctorEmail key={key} tenant={tenant} />;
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
                      !!id && (["doctor_code", "license_number"].includes(key) ||
                        (!admin && ["first_name", "last_name", "title", "consultation_fee"].includes(key)));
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
                    disabled={!admin}
                    name="active"
                    defaultChecked={doctor?.is_active ?? true}
                  />{" "}
                  เปิดใช้งานแพทย์
                </label>
              </section>
              <section>
                <fieldset disabled={!admin}>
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
                </fieldset>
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
          {error && <p role="alert">{error}</p>}
          <div className="docBar">
            <Link href={back}>กลับรายการ</Link>
            {admin && doctor && mode === "profile" && (
              <button type="button" className="deleteDoctor" onClick={remove}>
                {pending === "delete" ? "กำลังลบ…" : "ลบแพทย์"}
              </button>
            )}
            {writable && <button className="go" disabled={mode === "hours" && !hours}>
              {pending === "save"
                ? "กำลังบันทึก…"
                  : mode === "hours"
                    ? "บันทึกตารางตรวจ"
                    : "บันทึกข้อมูลแพทย์"}
            </button>}
          </div>
        </fieldset>
      </form>}
    </>
  );
}
