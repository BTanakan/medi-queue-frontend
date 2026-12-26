import type { Member } from "./model";

const clinics = [
  { id: 1, name: "คลินิกสุขใจ" },
  { id: 2, name: "คลินิกเวชกรรมสุขใจ" },
  { id: 3, name: "คลินิกทันตกรรมยิ้มใส" },
];

const people: [
  number,
  string,
  string | null,
  string | null,
  number,
  boolean,
][] = [
  [1, "tanakan", "Tanakan", "Khongfai", 2, true],
  [2, "clinicadmin01", null, null, 2, true],
  [1, "pimchanok", "พิมพ์ชนก", "วัฒนกุล", 4, true],
  [3, "nattapon", "ณัฐพล", "ธนากิจ", 3, false],
  [1, "arisa", "อริสา", "ชูศรี", 3, true],
  [2, "alex", "Alex", "Lee", 4, true],
  [1, "kawin", "กวิน", "ดีพร้อม", 5, false],
  [3, "sirinya", "สิรินยา", "มณีรัตน์", 2, true],
];

export function demoDirectory(superAdmin: boolean) {
  const tenants = superAdmin ? clinics : clinics.slice(0, 1);
  const members: Member[] = [];
  people.forEach(
    ([tenant_id, alias, first_name, last_name, role_id, is_active], i) => {
      const tenant = tenants.find((t) => t.id === tenant_id);
      if (!tenant) return;
      members.push({
        user_id: "00000000-0000-4000-8000-" + String(i + 10).padStart(12, "0"),
        email: alias + "@example.com",
        first_name,
        last_name,
        phone_number: i < 2 ? null : "080000000" + i,
        tenant_id,
        tenant_name: tenant.name,
        role_id,
        is_active,
        ...(superAdmin ? { platform_role_id: role_id } : {}),
      });
    },
  );
  return { tenants, members };
}
