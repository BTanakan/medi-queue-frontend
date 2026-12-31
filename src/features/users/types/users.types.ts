import * as z from "zod";
import { assignablePlatformRoles } from "@/src/lib/roles";

export const UserRoleRequestSchema = z.strictObject({
  role_id: z.int().refine((id) => assignablePlatformRoles.includes(id)),
});

export const MemberSchema = z.object({
  user_id: z.guid(),
  email: z.string().nullable(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  phone_number: z.string().nullable(),
  tenant_id: z.int().positive().nullable(),
  tenant_name: z.string().nullable(),
  role_id: z.int().nullable(),
  platform_role_id: z.int().nullish(),
  is_active: z.boolean().nullable(),
});

export const GetListResponseSchema = z.object({
  data: z.array(MemberSchema).nullable(),
});

export const UserRoleResponseSchema = z.object({
  data: MemberSchema.pick({ user_id: true, role_id: true }),
});

export const clinicRoles = [2, 3, 4];
const roleSchema = z.int().refine((id) => clinicRoles.includes(id));

export const CreateRequestSchema = z.object({
  user_id: MemberSchema.shape.user_id,
  role_id: roleSchema,
});

export const UpdateRequestSchema = z
  .object({
    first_name: z.string().trim().min(1).max(100),
    last_name: z.string().trim().min(1).max(100),
    phone_number: z.string().max(32),
    role_id: roleSchema,
    is_active: z.boolean(),
  })
  .partial()
  .refine((payload) => Object.keys(payload).length > 0);

export type Member = z.infer<typeof MemberSchema>;
export type GetListResponse = z.infer<typeof GetListResponseSchema>;
export type CreateUserRequest = z.infer<typeof CreateRequestSchema>;
export type UpdateUserRequest = z.infer<typeof UpdateRequestSchema>;
