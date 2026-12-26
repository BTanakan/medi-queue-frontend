import { Input } from "./ui";
import type { Contact } from "../users/model";

export default function ContactFields({ person }: { person: Contact }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          ชื่อ
          <Input
            name="first_name"
            defaultValue={person.first_name ?? ""}
            autoComplete="given-name"
          />
        </label>
        <label>
          นามสกุล
          <Input
            name="last_name"
            defaultValue={person.last_name ?? ""}
            autoComplete="family-name"
          />
        </label>
      </div>
      <label>
        เบอร์โทรศัพท์
        <Input
          name="phone_number"
          type="tel"
          autoComplete="tel"
          defaultValue={person.phone_number ?? ""}
        />
      </label>
    </>
  );
}
