import { apiRequest } from "@/src/lib/api/fetcher";
import {
  CreateRequestSchema,
  GetListResponseSchema,
  UpdateRequestSchema,
  UserRoleResponseSchema,
  UserRoleRequestSchema,
  type CreateUserRequest,
  type GetListResponse,
  type Member,
  type UpdateUserRequest,
} from "../types/users.types";

function tenantUsers(tenantId: number) {
  return `/tenants/${tenantId}/users`;
}

export const resourceService = {
  getRole: async (userId: string, signal?: AbortSignal) => {
    const response = await apiRequest<unknown>(`/users/${userId}/role`, { signal });
    return UserRoleResponseSchema.parse(response).data.role_id;
  },

  saveRole: async (userId: string, current: number | null, next: number | null) => {
    await apiRequest<void>(`/users/${userId}/role`, {
      method: next === null ? "DELETE" : current === null ? "POST" : "PATCH",
      body: next === null ? undefined : UserRoleRequestSchema.parse({ role_id: next }),
    });
  },

  getAll: async (
    tenantId: number | null,
    signal?: AbortSignal,
    email?: string,
  ): Promise<Member[]> => {
    const path = tenantId === null ? "/users" : tenantUsers(tenantId);
    const members: Member[] = [];
    const limit = 100;
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (tenantId !== null && email?.trim()) params.set("email", email.trim());
      const response = await apiRequest<GetListResponse>(
        `${path}?${params}`,
        { signal },
      );
      const { data } = GetListResponseSchema.parse(response);
      if (data === null) return members;
      members.push(...data);
      if (data.length < limit) return members;
    }
  },

  create: async (
    tenantId: number,
    payload: CreateUserRequest,
  ): Promise<void> => {
    await apiRequest<void>(tenantUsers(tenantId), {
      method: "POST",
      body: CreateRequestSchema.parse(payload),
    });
  },

  update: async (
    tenantId: number,
    payload: UpdateUserRequest,
  ): Promise<void> => {
    await apiRequest<void>(tenantUsers(tenantId), {
      method: "PATCH",
      body: UpdateRequestSchema.parse(payload),
    });
  },
};
