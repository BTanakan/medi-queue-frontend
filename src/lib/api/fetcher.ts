// นี่คือ Fetch Wrapper กลาง ทุก Service จะใช้ตัวนี้ ไม่ต้องเขียน fetch() ซ้ำทุก Endpoint

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

const API_BASE_URL = "/api";

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers, ...config } = options;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...config,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(error?.message || `HTTP Error: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
