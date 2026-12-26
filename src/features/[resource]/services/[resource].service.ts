import { apiRequest } from "@/src/lib/api/fetcher";
import type {
  Entity,
  GetListParams,
  GetListResponse,
  GetDetailResponse,
  CreateRequest,
  CreateResponse,
  UpdateRequest,
  UpdateResponse,
} from "../types/[resource].types";

const BASE_ENDPOINT = "/[resource]";

export const resourceService = {
  // GET /[resource]
  getAll: async (params?: GetListParams): Promise<Entity[]> => {
    const query = new URLSearchParams();

    Object.entries(params ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        query.set(key, String(value));
      }
    });

    const suffix = query.toString() ? `?${query.toString()}` : "";

    const response = await apiRequest<GetListResponse>(
      `${BASE_ENDPOINT}${suffix}`,
    );

    return response.data;
  },

  // GET /[resource]/:id
  getById: async (id: number): Promise<Entity> => {
    const response = await apiRequest<GetDetailResponse>(
      `${BASE_ENDPOINT}/${id}`,
    );

    return response.data;
  },

  // POST /[resource]
  create: async (payload: CreateRequest): Promise<Entity> => {
    const response = await apiRequest<CreateResponse>(BASE_ENDPOINT, {
      method: "POST",
      body: payload,
    });

    return response.data;
  },

  // PATCH /[resource]/:id
  update: async (id: number, payload: UpdateRequest): Promise<Entity> => {
    const response = await apiRequest<UpdateResponse>(
      `${BASE_ENDPOINT}/${id}`,
      {
        method: "PATCH",
        body: payload,
      },
    );

    return response.data;
  },

  // DELETE /[resource]/:id
  delete: async (id: number): Promise<void> => {
    await apiRequest<void>(`${BASE_ENDPOINT}/${id}`, {
      method: "DELETE",
    });
  },
};
