import { apiRequest } from "@/src/lib/api/fetcher";
import {
  CreateRequestSchema,
  GetListResponseSchema,
  UpdateRequestSchema,
  type CreateUserRequest,
  type GetListResponse,
  type Member,
  type UpdateUserRequest,
} from "../types/users.types";

function tenantUsers(tenantId: number) {
  return `/tenants/${tenantId}/users`;
}

export const resourceService = {
  getAll: async (
    tenantId: number | null,
    signal?: AbortSignal,
  ): Promise<Member[]> => {
    const path = tenantId === null ? "/users" : tenantUsers(tenantId);
    const members: Member[] = [];
    const limit = 100;
    for (let page = 1; ; page++) {
      const response = await apiRequest<GetListResponse>(
        `${path}?page=${page}&limit=${limit}`,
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
    userId: string,
    payload: UpdateUserRequest,
  ): Promise<void> => {
    await apiRequest<void>(`${tenantUsers(tenantId)}/${userId}`, {
      method: "PATCH",
      body: UpdateRequestSchema.parse(payload),
    });
  },
};
