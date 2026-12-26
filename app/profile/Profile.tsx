"use client";
import { useState } from "react";
import { Button } from "../components/ui";
import ContactFields from "../components/ContactFields";
import { fullName, readContact, type Contact } from "../users/model";

export default function Profile({
  initial,
  email,
}: {
  initial: Contact;
  email: string;
}) {
  const [person, setPerson] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const name = fullName(person) || email || "สมาชิก";
  return (
    <>
      <h1 className="mb-7 text-4xl font-extrabold">โปรไฟล์ของฉัน</h1>
      <div className="grid overflow-hidden rounded-xl border border-zinc-200 bg-white md:grid-cols-[32%_1fr]">
        <aside className="bg-zinc-950 p-8 text-white">
          <div className="mb-5 grid size-16 place-items-center rounded-full bg-(--accent) text-3xl font-bold text-black">
            {name[0].toUpperCase()}
          </div>
          <h2 className="text-xl font-bold wrap-anywhere">{name}</h2>
          <p className="mt-2 text-zinc-300 wrap-anywhere">
            {email || "ไม่มีอีเมล"}
          </p>
        </aside>
        <section className="p-6 sm:p-9">
          <h2 className="mb-6 text-xl font-bold">ข้อมูลส่วนตัว</h2>
          {editing ? (
            <form
              className="grid gap-5 [&_label]:grid [&_label]:gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setPerson(readContact(new FormData(e.currentTarget)));
                setEditing(false);
                setSaved(true);
              }}
            >
              <ContactFields person={person} />
              <div className="flex justify-end gap-2">
                <Button onClick={() => setEditing(false)}>ยกเลิก</Button>
                <Button primary type="submit">
                  บันทึก
                </Button>
              </div>
            </form>
          ) : (
            <>
              <dl className="divide-y divide-zinc-100">
                {Object.entries({
                  ชื่อ: person.first_name,
                  นามสกุล: person.last_name,
                  เบอร์โทรศัพท์: person.phone_number,
                  อีเมล: email,
                }).map(([label, value]) => (
                  <div
                    className="grid grid-cols-[35%_1fr] gap-2 py-4"
                    key={label}
                  >
                    <dt className="text-zinc-500">{label}</dt>
                    <dd className="font-semibold wrap-anywhere">
                      {value || "ไม่ได้ระบุ"}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span role="status">{saved && "บันทึกในหน้าตัวอย่างแล้ว"}</span>
                <Button
                  primary
                  onClick={() => {
                    setEditing(true);
                    setSaved(false);
                  }}
                >
                  แก้ไขโปรไฟล์
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
