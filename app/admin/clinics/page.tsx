import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import { isSuperAdmin } from "@/src/lib/roles";
import ClinicManager from "./ClinicManager";
import "./clinics.css";

export const metadata = { title: "Clinic Management | MediQueue" };

async function Clinics() {
  const session = await auth0.getSession();
  if (!session?.user) redirect("/auth/login?returnTo=%2Fadmin%2Fclinics");

  const response = await backendMe().catch(() => null);
  if (!response?.ok) return <Notice expired={response?.status === 401} />;
  const profile = await response.json().catch(() => null);
  if (!profile) return <Notice />;
  if (
    profile?.authenticated !== true ||
    profile.sub !== session.user.sub ||
    !isSuperAdmin(profile.user?.role_id)
  )
    redirect("/");

  return (
    <ClinicManager
      account={session.user.sub}
      name={session.user.name || session.user.email || "Super Admin"}
    />
  );
}

function Notice({ expired = false }: { expired?: boolean }) {
  return (
    <main
      className="grid min-h-screen place-content-center gap-4 bg-slate-50 text-center text-slate-800"
      lang="th"
    >
      <h1>{expired ? "เซสชันหมดอายุ" : "ตรวจสอบสิทธิ์ไม่สำเร็จ"}</h1>
      <a
        className="text-teal-700 underline"
        href={
          expired ? "/auth/login?returnTo=%2Fadmin%2Fclinics" : "/admin/clinics"
        }
      >
        {expired ? "เข้าสู่ระบบอีกครั้ง" : "ลองอีกครั้ง"}
      </a>
      <Link href="/">กลับหน้าหลัก</Link>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={<p className="p-10 text-center">กำลังตรวจสอบสิทธิ์…</p>}
    >
      <Clinics />
    </Suspense>
  );
}
