import * as z from "zod";

/**
 * Entity
 */

export const UserSchema = z.object({
  user_id: z.string(),
  email: z.email(),
  first_name: z.string(),
  last_name: z.string(),
  phone_number: z.string().nullable(),
  date_of_birth: z.string().nullable(),
  gender: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  address: z.string().nullable(),
});
/**
 * API Response
 */

export const GetDetailResponseSchema = z.object({
  data: UserSchema,
});

/**
 * API Request
 */

export const UpdateRequestSchema = z.object({
  address: z.string().nullable(),
  date_of_birth: z.string().nullable(),
  first_name: z.string(),
  gender: z.string().nullable(),
  last_name: z.string(),
  phone_number: z.string().nullable(),
  profile_image_url: z.string().nullable(),
});

/**
 * Types
 */
export type User = z.infer<typeof UserSchema>;
export type GetDetailResponse = z.infer<typeof GetDetailResponseSchema>;
export type UpdateUserRequest = z.infer<typeof UpdateRequestSchema>;
