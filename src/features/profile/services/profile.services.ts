import { apiRequest } from "@/src/lib/api/fetcher";
import {
  GetDetailResponse,
  UpdateUserRequest,
  User,
} from "../types/profile.types";

const BASE_ENDPOINT = "/me/profile";

export const resourceService = {
  // GET /v1/me/profile
  getAll: async (): Promise<User> => {
    const response = await apiRequest<GetDetailResponse | User>(BASE_ENDPOINT);
    return "data" in response ? response.data : response;
  },

  // PATCH /v1/me/profile
  update: async (payload: UpdateUserRequest): Promise<void> => {
    await apiRequest<void>(BASE_ENDPOINT, {
      method: "PATCH",
      body: payload,
    });
  },
};
