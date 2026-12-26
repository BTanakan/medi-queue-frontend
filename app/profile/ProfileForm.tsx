import { LoaderCircle } from "lucide-react";
import { Button, Input, Select } from "../components/ui";
import ContactFields from "../components/ContactFields";
import { readContact } from "../users/model";
import type {
  User,
  UpdateUserRequest,
} from "@/src/features/profile/types/profile.types";

export const genders: Record<string, string> = {
  male: "ชาย",
  female: "หญิง",
  other: "อื่น ๆ",
};

export default function ProfileForm({
  profile,
  onCancel,
  isUpdating,
  updateFailed,
  onSave,
}: {
  profile: User;
  onCancel: () => void;
  isUpdating: boolean;
  updateFailed: boolean;
  onSave: (payload: UpdateUserRequest) => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (isUpdating) return;
        const data = new FormData(event.currentTarget);
        const contact = readContact(data);
        const optional = (key: string) =>
          data.get(key)?.toString().trim() || null;
        onSave({
          first_name: contact.first_name ?? "",
          last_name: contact.last_name ?? "",
          phone_number: contact.phone_number,
          date_of_birth: optional("date_of_birth"),
          gender: optional("gender"),
          address: optional("address"),
          profile_image_url: optional("profile_image_url"),
        });
      }}
    >
      <fieldset
        disabled={isUpdating}
        className="grid min-w-0 gap-5 [&_label]:grid [&_label]:gap-2"
      >
        <ContactFields person={profile} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            วันเกิด
            <Input
              name="date_of_birth"
              type="date"
              defaultValue={profile.date_of_birth?.slice(0, 10) ?? ""}
            />
          </label>
          <label>
            เพศ
            <Select name="gender" defaultValue={profile.gender ?? ""}>
              <option value="">ไม่ระบุ</option>
              {Object.entries(genders).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
              {profile.gender && !Object.hasOwn(genders, profile.gender) && (
                <option value={profile.gender}>{profile.gender}</option>
              )}
            </Select>
          </label>
        </div>
        <label>
          ที่อยู่
          <textarea
            name="address"
            rows={3}
            className="rounded-md border border-zinc-300 p-3"
            defaultValue={profile.address ?? ""}
          />
        </label>
        <label>
          URL รูปโปรไฟล์
          <Input
            name="profile_image_url"
            type="url"
            pattern="https?://.+"
            placeholder="https://example.org/avatar.jpg"
            defaultValue={profile.profile_image_url ?? ""}
          />
        </label>
        {updateFailed && (
          <p role="alert" className="text-red-700">
            บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel}>ยกเลิก</Button>
          <Button primary type="submit">
            {isUpdating && <LoaderCircle className="animate-spin" size={16} />}
            {isUpdating ? "กำลังบันทึก…" : "บันทึก"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
