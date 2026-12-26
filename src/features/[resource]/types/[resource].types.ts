/**
 * Entity
 */
export type Entity = {
  id: number;
  // Add fields here
};

/**
 * API Response
 */
export type GetListResponse = {
  data: Entity[];
};

export type GetDetailResponse = {
  data: Entity;
};

export type CreateResponse = {
  data: Entity;
};

export type UpdateResponse = {
  data: Entity;
};

/**
 * API Request
 */
export type CreateRequest = {
  // Add fields here
};

export type UpdateRequest = {
  // Add fields here
};

/**
 * Query Parameters
 */
export type GetListParams = {
  page?: number;
  limit?: number;
  search?: string;
};
