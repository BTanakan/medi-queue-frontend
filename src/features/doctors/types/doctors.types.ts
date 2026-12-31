export type Interval = { start_time: string; end_time: string };
export type Shift = Interval & {
  day_of_week: number;
  slot_duration: number;
  is_active: boolean;
  breaks: (Interval & { reason: string })[];
};
export type Specialty = {
  id: number;
  name_th: string;
  name_en?: string | null;
  is_primary?: boolean;
};
export type Doctor = {
  id: number;
  tenant_id: number;
  doctor_code: string;
  title: string | null;
  first_name: string;
  last_name: string;
  nickname?: string | null;
  phone_number?: string;
  email?: string;
  profile_image_url?: string | null;
  bio?: string | null;
  license_number?: string;
  consultation_fee: number | null;
  is_active: boolean;
  is_account_linked: boolean;
  is_owner?: boolean;
  specialties: Specialty[];
  schedules?: Shift[];
};
export type Member = {
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  role_id: number;
  role_name: string;
  is_active: boolean;
};

export type Item = {
  id: number;
  start_time?: string;
  end_time?: string;
  day_of_week?: number;
  slot_duration?: number;
  is_active?: boolean;
  breaks?: Item[];
  start_at?: string;
  end_at?: string;
  holiday_type?: string;
  reason?: string | null;
};
export type Clinic = { id: number; name: string; role: number; timezone?: string };
export type Page<T> = {
  data: T[] | null;
  pagination: { total: number; total_pages: number };
};
export type Account = Member & { doctor_id: number };
export type DoctorInput = Record<string, unknown>;
export type Schedule = Shift & Item;
