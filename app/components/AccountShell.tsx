import Link from "next/link";
import type { ReactNode } from "react";

export default function AccountShell({
  children,
  section,
}: {
  children: ReactNode;
  section: string;
}) {
  return (
    <div
      lang="th"
      className="min-h-screen bg-[#f4f5f6] text-sm text-zinc-950 [--accent:#93ff00] [&_button]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-green-700"
    >
      <header className="border-b border-zinc-200 bg-white">
        <nav className="mx-auto flex h-18 w-[92%] max-w-[1240px] items-center justify-between">
          <Link
            href="/"
            className="text-2xl font-black italic tracking-tighter"
          >
            MEDI<span className="shadow-[inset_0_-8px_#93ff00]">QUEUE</span>+
          </Link>
          <Link href="/" className="font-semibold hover:underline">
            ← หน้าหลัก
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-[92%] max-w-[1240px] py-9">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <b className="bg-(--accent) px-2 py-1 text-xs tracking-wider">
            MEDIQUEUE / {section}
          </b>
          <span className="text-xs text-zinc-600">
            โหมดตัวอย่าง · การแก้ไขจะหายเมื่อรีเฟรช
          </span>
        </div>
        {children}
      </main>
    </div>
  );
}
