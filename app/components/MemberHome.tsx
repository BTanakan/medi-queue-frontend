"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { canAccessManagement, platformRoleId, thaiRoleName, userRoleId } from "@/src/lib/roles";
import "./member.css";

const upcoming = [
  [
    "Appointment Management",
    "จัดการนัดหมาย",
    "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
  ],
  [
    "Patient Management",
    "จัดการข้อมูลผู้ป่วย",
    "M3 4h18v16H3zM11 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0M6 16q3-5 6 0m3-6h3m-3 4h3",
  ],
  [
    "Queue Management",
    "จัดลำดับและติดตามคิว",
    "M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1",
  ],
  [
    "Dashboard & Notification",
    "ดูภาพรวมและการแจ้งเตือน",
    "M3 3h7v10H3zM14 3h7v5h-7zM3 17h7v4H3zM14 12h7v9h-7z",
  ],
];

function Icon({ path }: { path: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

type Access = "loading" | "error" | { clinics: boolean; doctors: boolean; users: boolean };

async function checkAccess(signal: AbortSignal): Promise<{ access: Access; role?: string }> {
  const response = await fetch("/api/me", { cache: "no-store", signal });
  if (!response.ok) return { access: "error" };
  const data = await response.json();
  if (data?.authenticated !== true) return { access: "error" };
  const role = thaiRoleName(userRoleId(data.user));
  const access = {
    users: canAccessManagement(platformRoleId(data.user)),
    clinics: data.canManageClinics === true,
    doctors: data.canManageDoctors === true,
  };
  return { access, role };
}

export default function MemberHome({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [access, setAccess] = useState<Access>("loading");
  const [role, setRole] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      checkAccess(controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setAccess(result.access);
          setRole(result.role);
        })
        .catch(() => {
          if (!controller.signal.aborted) setAccess("error");
        });
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);
  const permissions = typeof access === "object" ? access : null;
  const accessStatus =
    access === "error" ? "ตรวจสอบสิทธิ์ไม่สำเร็จ" : "กำลังตรวจสอบสิทธิ์…";
  const clinic = (
    <>
      <Icon path="M3 21h18M5 21V3h14v18M9 21v-6h6v6M12 6v6M9 9h6" />
      <strong>Clinic Management</strong>
      <span>จัดการข้อมูลคลินิกและเวลาเปิด–ปิด</span>
    </>
  );
  return (
    <div className="member" lang="th" id="home">
      <header>
        <nav aria-label="เมนูบัญชี">
          <a href="#home" className="memberLogo">
            MEDI<span>QUEUE</span>+
          </a>
          <button onClick={() => dialog.current?.showModal()}>
            <span>{name}</span>
            {role && <span> ({role})</span>}
          </button>
          <a href="/auth/logout">ออกจากระบบ ↗</a>
        </nav>
      </header>
      <main>
        <div className="memberTitle">
          <div>
            <b>MEDIQUEUE / MEMBER</b>
            <h1>เมนูใช้งาน</h1>
          </div>
          <p>
            สวัสดี <strong>{name}</strong>
          </p>
        </div>
        <div className="memberGrid">
          <Link className="module live" href="/profile">
            <Icon path="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2z" />
            <strong>Profile</strong>
            <span>ดูและแก้ไขข้อมูลส่วนตัว</span>
          </Link>
          {permissions?.users && (
            <Link className="module live" href="/users">
              <Icon path="M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a7 5 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8m2 3q3 1 3 6" />
              <strong>User Management</strong>
              <span>จัดการผู้ใช้และบทบาทในคลินิก</span>
            </Link>
          )}
          {permissions?.clinics ? (
            <Link className="module live" href="/clinics">
              {clinic}
            </Link>
          ) : (
            <div className="module" aria-live="polite">
              {clinic}
              {access === "error" ? (
                <button
                  className="retry"
                  onClick={() => {
                    setAccess("loading");
                    setAttempt((n) => n + 1);
                  }}
                >
                  ตรวจสอบสิทธิ์ไม่สำเร็จ · ลองอีกครั้ง
                </button>
              ) : (
                <small>
                  {access === "loading" ? accessStatus : "เฉพาะผู้ดูแลระบบหลักและผู้ดูแลคลินิก"}
                </small>
              )}
            </div>
          )}
          {permissions?.doctors ? (
            <Link className="module live" href="/doctors">
              <Icon path="M4 3v6a5 5 0 0 0 10 0V3M4 3h2m6 0h2M9 14v2a5 5 0 0 0 10 0v-4M21 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0" />
              <strong>Doctor Management</strong>
              <span>จัดการแพทย์ ตารางตรวจ และวันหยุด</span>
            </Link>
          ) : (
            <div className="module">
              <strong>Doctor Management</strong>
              <small>
                {access === "loading" || access === "error"
                  ? accessStatus
                  : "ต้องมีสิทธิ์ผู้ดูแลคลินิก"}
              </small>
            </div>
          )}
        </div>
        <h2>เมนูที่กำลังพัฒนา</h2>
        <div className="upcoming">
          {upcoming.map(([title, description, path]) => (
            <article className="module" key={title}>
              <Icon path={path} />
              <strong>{title}</strong>
              <span>{description}</span>
              <small>ยังไม่รองรับขณะนี้</small>
            </article>
          ))}
        </div>
      </main>
      <dialog ref={dialog} aria-labelledby="profileTitle">
        <h2 id="profileTitle">Profile</h2>
        <dl>
          <dt>ชื่อผู้ใช้</dt>
          <dd>{name}</dd>
          <dt>อีเมล</dt>
          <dd>{email || "ไม่ได้ระบุ"}</dd>
          <dt>สิทธิ์การใช้งาน</dt>
          <dd>{role ?? (permissions ? "ไม่ระบุบทบาท" : accessStatus)}</dd>
        </dl>
        <form method="dialog">
          <Link href="/profile">แก้ไขโปรไฟล์</Link>
          <a href="/auth/login?prompt=login">เปลี่ยนบัญชี ↗</a>
          <button>ปิด</button>
        </form>
      </dialog>
    </div>
  );
}
