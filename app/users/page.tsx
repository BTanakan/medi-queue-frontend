import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth0 } from "@/src/lib/auth0";
import { backendMe } from "@/src/lib/backend-me";
import {
  canAccessManagement,
  isSuperAdmin,
  platformRoleId,
} from "@/src/lib/roles";
import AccountShell from "../components/AccountShell";
import Directory from "./Directory";
import { demoDirectory } from "./demo";

export const metadata = { title: "จัดการผู้ใช้ | MediQueue" };

async function Users() {
  const session = await auth0.getSession();
  if (!session?.user) redirect("/auth/login?returnTo=/users");
  const response = await backendMe().catch(() => null);
  const profile = response?.ok ? await response.json().catch(() => null) : null;
  if (!profile)
    return (
      <AccountShell section="USERS">
        <p>
          ตรวจสอบสิทธิ์ไม่สำเร็จ{" "}
          <a className="underline" href="/users">
            ลองอีกครั้ง
          </a>
        </p>
      </AccountShell>
    );
  const role = platformRoleId(profile.user);
  if (
    profile.authenticated !== true ||
    profile.sub !== session.user.sub ||
    !canAccessManagement(role)
  )
    redirect("/");
  const superAdmin = isSuperAdmin(role);
  return (
    <AccountShell section="USERS">
      <Directory
        key={session.user.sub}
        superAdmin={superAdmin}
        {...demoDirectory(superAdmin)}
      />
    </AccountShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-10">กำลังตรวจสอบสิทธิ์…</p>}>
      <Users />
    </Suspense>
  );
}
