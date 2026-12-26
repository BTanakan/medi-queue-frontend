import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import { isSuperAdmin } from "@/src/lib/roles";
import ClinicManager from "./ClinicManager";
import "./clinics.css";

import { listClinics } from "@/src/lib/clinic-memberships";

type Props = { platformOnly: boolean };

async function Clinics({ platformOnly }: Props) {
  const session = await auth0.getSession();
  const path = platformOnly ? "/admin/clinics" : "/clinics";
  if (!session?.user)
    redirect("/auth/login?returnTo=" + encodeURIComponent(path));

  const response = await backendMe().catch(() => null);
  if (!response?.ok)
    return <Notice path={path} expired={response?.status === 401} />;
  const profile = await response.json().catch(() => null);
  if (!profile) return <Notice path={path} />;
  if (profile?.authenticated !== true || profile.sub !== session.user.sub)
    redirect("/");

  const superAdmin = isSuperAdmin(profile.user?.role_id);
  if (platformOnly && !superAdmin) redirect("/");
  const clinics = await listClinics().catch(() => null);
  if (!superAdmin && !clinics) return <Notice path={path} />;
  if (!superAdmin && !clinics?.length) redirect("/");
  return (
    <ClinicManager
      superAdmin={superAdmin}
      initial={clinics}
      name={session.user.name || session.user.email || "Admin"}
    />
  );
}

function Notice({
  expired = false,
  path,
}: {
  expired?: boolean;
  path: string;
}) {
  return (
    <main
      className="grid min-h-screen place-content-center gap-4 bg-slate-50 text-center text-slate-800"
      lang="th"
    >
      <h1>{expired ? "เซสชันหมดอายุ" : "ตรวจสอบสิทธิ์ไม่สำเร็จ"}</h1>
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
