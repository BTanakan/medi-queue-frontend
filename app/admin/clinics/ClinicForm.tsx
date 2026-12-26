import { useRef, type FormEvent } from "react";
import type { Clinic } from "./clinic";
import { ClinicDetails, OpeningHours, AdditionalDetails } from "./ClinicFields";
import Icon from "./Icon";

type Props = {
  clinicRole: string | null;
  draft: Clinic;
  original: Clinic;
  pending: boolean;
  dirty: boolean;
  error: string;
  notice: string;
  change: (fields: Partial<Clinic>) => void;
  save: (event: FormEvent) => void;
  reset: () => void;
  remove: () => void;
};

export default function ClinicForm({
  clinicRole,
  draft, original, pending, dirty, error, notice, change, save, reset, remove,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const existing = draft.id !== 0;
  return (
    <>
      <form className="panel" onSubmit={save}>
        <div
          className={error ? "feedback error" : "feedback"}
          role={error ? "alert" : "status"}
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
        {existing && (
          <p>{clinicRole ? `สิทธิ์ของคุณในคลินิกนี้ · ${clinicRole}` : "โหลดสิทธิ์ในคลินิกนี้ไม่สำเร็จ"}</p>
        )}
        <fieldset disabled={pending} className="columns">
          <ClinicDetails draft={draft} change={change} />
          <section>
            <OpeningHours draft={draft} change={change} />
            <AdditionalDetails draft={draft} change={change} />
          </section>
        </fieldset>
        <footer>
          {existing ? (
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
            onClick={reset}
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
      {existing && (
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
              onClick={() => {
                dialog.current?.close();
                remove();
              }}
              disabled={pending}
            >
              ยืนยันการลบ
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
