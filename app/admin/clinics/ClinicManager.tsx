"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createClinic, getClinic, updateClinic, deleteClinic } from "./actions";
import {
  clinicPatch,
  newClinic,
  validateClinic,
  type Clinic,
  type Summary,
} from "./clinic";
import ClinicList from "./ClinicList";
import ClinicForm from "./ClinicForm";
import Icon from "./Icon";

export default function ClinicManager({ initial }: { initial: Summary[] }) {
  const [clinics, setClinics] = useState(initial);
  const [draft, setDraft] = useState<Clinic>(newClinic);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [original, setOriginal] = useState<Clinic>(newClinic);
  const [role, setRole] = useState<string | null>(null);
  const existing = draft.id !== 0;
  const dirty = existing
    ? Object.keys(clinicPatch(original, draft)).length > 0
    : JSON.stringify(original) !== JSON.stringify(draft);

  function change(fields: Partial<Clinic>) {
    setDraft({ ...draft, ...fields });
    setNotice("");
    setError("");
  }

  function load(clinic: Clinic, clinicRole: string | null = null, message = "") {
    setRole(clinicRole);
    setDraft(clinic);
    setOriginal(clinic);
    setNotice(message);
    setError("");
  }

  function remove() {
    if (pending || !existing) return;
    startTransition(async () => {
      try {
        const result = await deleteClinic(original.id);
        if (!("deleted" in result))
          return setError(result.error ?? "ลบคลินิกไม่สำเร็จ");
        setClinics((current) => current.filter((c) => c.id !== original.id));
        setQuery("");
        load(newClinic(), null, `ลบคลินิก “${original.name}” แล้ว`);
      } catch {
        setError("ยังยืนยันผลการลบไม่ได้ กรุณารีเฟรชรายการ");
      }
    });
  }

  function select(id: number) {
    if (
      pending ||
      (dirty &&
        !window.confirm("ต้องการละทิ้งข้อมูลที่ยังไม่ได้บันทึกหรือไม่?"))
    )
      return;
    if (id === 0) {
      load(newClinic());
      requestAnimationFrame(() =>
        document.getElementById("clinic-name")?.focus(),
      );
      return;
    }
    startTransition(async () => {
      try {
        const result = await getClinic(id);
        if (result.clinic) load(result.clinic, result.role);
        else setError(result.error ?? "โหลดข้อมูลคลินิกไม่สำเร็จ");
      } catch {
        setError("โหลดข้อมูลคลินิกไม่สำเร็จ");
      }
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (pending || (existing && !dirty)) return;
    const message = validateClinic(draft);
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
        load(clinic, result.role, existing ? "บันทึกการแก้ไขแล้ว" : "สมัครคลินิกสำเร็จ");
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
        <button
          key="สมัครคลินิกใหม่"
          className="primary"
          disabled={pending}
          onClick={() => select(0)}
        >
          <Icon name="plus" />
          สมัครคลินิกใหม่
        </button>
      </div>
      <div className="workspace">
        <ClinicList
          clinics={clinics}
          selected={draft.id}
          pending={pending}
          query={query}
          setQuery={setQuery}
          select={select}
        />
        <ClinicForm
          clinicRole={role}
          draft={draft}
          original={original}
          pending={pending}
          dirty={dirty}
          error={error}
          notice={notice}
          change={change}
          save={save}
          reset={() => load(original, role)}
          remove={remove}
        />
      </div>
    </main>
  );
}
