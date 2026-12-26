import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import { canAccessManagement, thaiRoleName, userRoleId } from "@/src/lib/roles";
import Icon from "./Icon";
import ClinicManager from "./ClinicManager";
import "./clinics.css";

import { listClinics } from "@/src/lib/clinic-memberships";

type Props = { path: "/admin/clinics" | "/clinics" };

async function Clinics({ path }: Props) {
  const session = await auth0.getSession();
  if (!session?.user)
    redirect("/auth/login?returnTo=" + encodeURIComponent(path));

  const response = await backendMe().catch(() => null);
  if (!response?.ok)
    return <Notice path={path} expired={response?.status === 401} />;
  const profile = await response.json().catch(() => null);
  if (!profile) return <Notice path={path} />;
  if (profile?.authenticated !== true || profile.sub !== session.user.sub)
    redirect("/");

  const roleId = userRoleId(profile.user);
  if (!canAccessManagement(roleId)) redirect("/");

  const clinics = await listClinics().catch(() => null);
  if (!clinics) return <Notice path={path} listError />;
  const name = session.user.name || session.user.email || "Admin";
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
              <small>{thaiRoleName(roleId)}</small>
            </div>
          </div>
        </div>
      </header>
      <ClinicManager initial={clinics} />
    </div>
  );
}

function Notice({
  expired = false,
  listError = false,
  path,
}: {
  expired?: boolean;
  listError?: boolean;
  path: string;
}) {
  return (
    <main
      className="grid min-h-screen place-content-center gap-4 bg-slate-50 text-center text-slate-800"
      lang="th"
    >
      <h1>{listError ? "โหลดรายการคลินิกไม่สำเร็จ" : expired ? "เซสชันหมดอายุ" : "ตรวจสอบสิทธิ์ไม่สำเร็จ"}</h1>
      <a
        className="text-teal-700 underline"
        href={
          expired ? "/auth/login?returnTo=" + encodeURIComponent(path) : path
        }
      >
        {expired ? "เข้าสู่ระบบอีกครั้ง" : "ลองอีกครั้ง"}
      </a>
      <Link href="/">กลับหน้าหลัก</Link>
    </main>
  );
}

export default function ClinicsPage(props: Props) {
  return (
    <Suspense
      fallback={<p className="p-10 text-center">กำลังตรวจสอบสิทธิ์…</p>}
    >
      <Clinics {...props} />
    </Suspense>
  );
}
