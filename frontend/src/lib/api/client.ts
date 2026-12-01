import createClient from "openapi-fetch";
import { API_ORIGIN, requestLanguage } from "./config";
import { safeFetch, toApiError } from "./errors";
import type { components, paths } from "./schema";
import { getAccessToken, refreshSession } from "./session";

export type Schemas = components["schemas"];

function prepare(request: Request, token: string | null) {
  request.headers.set("Accept-Language", requestLanguage());
  if (token) request.headers.set("Authorization", `Bearer ${token}`);
}

/** Token qoʻshadi; 401 da bir marta sessiyani yangilab, soʻrovni takrorlaydi. */
async function authFetch(request: Request): Promise<Response> {
  const retry = request.clone(); // tana bir marta oʻqiladi, shuning uchun oldindan nusxa
  const sentToken = getAccessToken();
  prepare(request, sentToken);
  const response = await safeFetch(request);
  if (response.status !== 401 || !sentToken) return response;
  // Token allaqachon boshqa soʻrov tomonidan yangilangan boʻlsa, qayta yangilash shart emas
  if (getAccessToken() === sentToken && !(await refreshSession())) return response;
  prepare(retry, getAccessToken());
  return safeFetch(retry);
}

/** Tiplar OpenAPI'dan: `npm run api:types` */
export const api = createClient<paths>({ baseUrl: API_ORIGIN, credentials: "include", fetch: authFetch });

/** openapi-fetch natijasidan maʼlumotni oladi yoki ApiError tashlaydi. */
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok) throw toApiError(response.status, error);
  return data as T;
}
