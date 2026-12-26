import { Input } from "./ui";
import { formatPhone, phoneDigits, type Contact } from "../users/model";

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
          inputMode="tel"
          placeholder="081-234-5678"
          pattern="02-[0-9]{3}-[0-9]{4}|0[689][0-9]-[0-9]{3}-[0-9]{4}|0[3457][0-9]-[0-9]{3}-[0-9]{3}"
          title="กรอกเบอร์มือถือ 10 หลัก หรือเบอร์โทรศัพท์บ้าน 9 หลัก"
          defaultValue={formatPhone(person.phone_number)}
          onChange={(event) => {
            const input = event.currentTarget;
            const before = input.value.slice(0, input.selectionStart ?? input.value.length);
            const digits = phoneDigits(before).length;
            input.value = formatPhone(input.value);
            let cursor = 0;
            for (let count = 0; count < digits && cursor < input.value.length; cursor++) {
              if (input.value[cursor] !== "-") count++;
            }
            input.setSelectionRange(cursor, cursor);
          }}
        />
      </label>
    </>
  );
}
