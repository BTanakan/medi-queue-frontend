import { Suspense } from "react";

import Landing from "./components/Landing";
import { auth0 } from "@/src/lib/auth0";
import MemberHome from "./components/MemberHome";

export const metadata = {
  title: "MediQueue | ระบบนัดหมายสำหรับคลินิกและทันตกรรม",
  description:
    "จองนัดหมายออนไลน์ จัดตารางแพทย์ และติดตามสถานะผู้ป่วยในที่เดียว",
};

async function HomeContent() {
  const session = await auth0.getSession();
  if (!session?.user) return <Landing />;

  return (
    <MemberHome
      key={session.user.sub}
      name={
        session.user.name ||
        session.user.nickname ||
        session.user.email ||
        "สมาชิก"
      }
      email={session.user.email ?? ""}
    />
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#efefef] flex items-center justify-center">
          <p className="text-gray-400">กำลังโหลด…</p>
        </main>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
