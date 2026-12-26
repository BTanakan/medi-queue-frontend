"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, Pencil } from "lucide-react";
import { Button } from "../components/ui";
import ProfileForm, { genders } from "./ProfileForm";
import { formatPhone, fullName, type Contact } from "../users/model";
import { useProfile } from "@/src/features/profile/hooks/use-profile";
import { usePatchProfile } from "@/src/features/profile/hooks/use-patch-profile";
import type { UpdateUserRequest } from "@/src/features/profile/types/profile.types";

type Props = {
  initial: Contact;
  email: string;
};

export default function Profile(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <ProfileContent {...props} />
    </QueryClientProvider>
  );
}

function ProfileContent({ initial, email: sessionEmail }: Props) {
  const { data: profile, isPending, isError, refetch } = useProfile();

  const {
    mutate: update,
    isPending: isUpdating,
    isError: updateFailed,
    isSuccess: saved,
    reset,
  } = usePatchProfile();

  const person = profile ?? initial;
  const [brokenImage, setBrokenImage] = useState<string>();
  const email = profile?.email ?? sessionEmail;
  const [editing, setEditing] = useState(false);

  function handleUpdate(payload: UpdateUserRequest) {
    if (isUpdating || !profile) return;
    update(payload, { onSuccess: () => setEditing(false) });
  }

  return (
    <>
      <h1 className="mb-7 text-4xl font-extrabold">โปรไฟล์ของฉัน</h1>
      <div className="grid overflow-hidden rounded-xl border border-zinc-200 bg-white md:grid-cols-[32%_1fr]">
        <aside className="min-w-0 bg-zinc-950 p-8 text-white">
          <div className="relative overflow-hidden mb-5 grid size-16 place-items-center rounded-full bg-(--accent) text-3xl font-bold text-black">
            {(fullName(person) || email || "U")[0].toUpperCase()}
            {profile?.profile_image_url &&
              /^https?:\/\//i.test(profile.profile_image_url) &&
              brokenImage !== profile.profile_image_url && (
                // Remote avatar hosts are supplied by the user.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.profile_image_url}
                  referrerPolicy="no-referrer"
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                  onError={() =>
                    setBrokenImage(profile.profile_image_url ?? undefined)
                  }
                />
              )}
          </div>
          <h2 className="text-xl font-bold wrap-anywhere">
            {fullName(person) || "สมาชิก"}
          </h2>
          <p className="mt-2 text-zinc-300 wrap-anywhere">
            {email || "ไม่มีอีเมล"}
          </p>
        </aside>
        <section className="min-w-0 p-6 sm:p-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              {editing ? "แก้ไขข้อมูลส่วนตัว" : "ข้อมูลส่วนตัว"}
            </h2>
            {profile && !editing && (
              <Button
                primary
                onClick={() => {
                  reset();
                  setEditing(true);
                }}
              >
                <Pencil aria-hidden size={16} />
                แก้ไขโปรไฟล์
              </Button>
            )}
          </div>
          {saved && !editing && (
            <p
              role="status"
              className="mb-3 rounded-md bg-green-50 p-3 text-green-900"
            >
              บันทึกข้อมูลแล้ว
            </p>
          )}
          {isPending && (
            <p role="status" className="flex items-center gap-2 text-zinc-600">
              <LoaderCircle aria-hidden size={18} className="animate-spin" />
              กำลังโหลดโปรไฟล์…
            </p>
          )}
          {isError && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-amber-800"
            >
              <CircleAlert aria-hidden size={18} />
              {profile ? "โหลดข้อมูลล่าสุดไม่สำเร็จ" : "โหลดโปรไฟล์ไม่สำเร็จ"}
              <button className="underline" onClick={() => void refetch()}>
                ลองอีกครั้ง
              </button>
            </div>
          )}
          {profile &&
            (editing ? (
              <ProfileForm
                profile={profile}
                isUpdating={isUpdating}
                updateFailed={updateFailed}
                onSave={handleUpdate}
                onCancel={() => {
                  reset();
                  setEditing(false);
                }}
              />
            ) : (
              <dl className="divide-y divide-zinc-100">
                {Object.entries({
                  ชื่อ: profile.first_name,
                  นามสกุล: profile.last_name,
                  เบอร์โทรศัพท์: formatPhone(profile.phone_number),
                  อีเมล: profile.email,
                  วันเกิด: profile.date_of_birth
                    ?.slice(0, 10)
                    .split("-")
                    .reverse()
                    .join("/"),
                  เพศ: profile.gender
                    ? (genders[profile.gender] ?? profile.gender)
                    : null,
                  ที่อยู่: profile.address,
                  "URL รูปโปรไฟล์": profile.profile_image_url,
                }).map(([label, value]) => (
                  <div
                    className="grid grid-cols-[35%_1fr] gap-2 py-4"
                    key={label}
                  >
                    <dt className="text-zinc-500">{label}</dt>
                    <dd className="font-semibold whitespace-pre-wrap wrap-anywhere">
                      {value || "ไม่ได้ระบุ"}
                    </dd>
                  </div>
                ))}
              </dl>
            ))}
        </section>
      </div>
    </>
  );
}
