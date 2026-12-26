export type Contact = {
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
};

export type Member = Contact & {
  user_id: string;
  email: string | null;
  tenant_id: number;
  tenant_name: string;
  role_id: number;
  platform_role_id?: number;
  is_active: boolean;
};

export const clinicRoles = [2, 3, 4, 5];

export function fullName(person: Contact) {
  return [person.first_name, person.last_name].filter(Boolean).join(" ");
}

export function readContact(data: FormData): Contact {
  const value = (key: string) => data.get(key)?.toString().trim() || null;
  return {
    first_name: value("first_name"),
    last_name: value("last_name"),
    phone_number: value("phone_number"),
  };
}
