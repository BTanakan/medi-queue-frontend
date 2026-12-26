import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth0 } from "@/src/lib/auth0";
import AccountShell from "../components/AccountShell";
import Profile from "./Profile";

export const metadata = { title: "โปรไฟล์ของฉัน | MediQueue" };

async function MyProfile() {
  const session = await auth0.getSession();
  if (!session?.user) redirect("/auth/login?returnTo=/profile");
  const user = session.user;
  return (
    <Profile
      key={user.sub}
      email={user.email ?? ""}
      initial={{
        first_name:
          user.given_name ||
          (!user.family_name && user.name !== user.email ? user.name : null) ||
          null,
        last_name: user.family_name ?? null,
        phone_number: user.phone_number ?? null,
      }}
    />
  );
}

export default function Page() {
  return (
    <AccountShell section="PROFILE">
      <Suspense fallback={<p>กำลังโหลด…</p>}>
        <MyProfile />
      </Suspense>
    </AccountShell>
  );
}
