/**
 * Sessiya. Access token FAQAT xotirada turadi; refresh token — httpOnly cookie (JavaScript koʻrmaydi).
 *
 * Muhim: backend har yangilashda refresh tokenni almashtiradi va eskisi qayta ishlatilsa butun sessiyani
 * bekor qiladi. Shuning uchun cookie'ni oʻzgartiradigan hamma soʻrov (refresh, kirish, chiqish):
 *  - bitta tab ichida bitta promise (`inflight`),
 *  - tablar orasida Web Locks bilan navbatma-navbat bajariladi.
 */
import { API_ORIGIN, requestLanguage } from "./config";
import { safeFetch, toApiError } from "./errors";

export type SessionStatus = "unknown" | "authenticated" | "anonymous" | "error";

const LOCK_NAME = "tuylar-auth";
const CHANNEL_NAME = "tuylar-session";

let accessToken: string | null = null;
let status: SessionStatus = "unknown";
/** Foydalanuvchi almashganda oshadi: eski foydalanuvchi keshi tozalanishi kerak */
let epoch = 0;
let inflight: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

const channel =
  typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL_NAME) : null;

export const getAccessToken = () => accessToken;
export const getStatus = () => status;
export const getEpoch = () => epoch;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(token: string | null, next: SessionStatus, newUser = false) {
  accessToken = token;
  if (newUser) epoch += 1;
  status = next;
  listeners.forEach((listener) => listener());
}

/** Web Locks faqat xavfsiz kontekstda bor (https yoki localhost). Boʻlmasa navbatsiz bajariladi. */
function withAuthLock<T>(job: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(LOCK_NAME, job) as Promise<T>;
  }
  return job();
}

function authRequest(path: string, body?: unknown): Promise<Response> {
  return safeFetch(`${API_ORIGIN}/api/v1/auth/${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Accept-Language": requestLanguage(),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Cookie orqali yangi access token oladi.
 * `true` — kirilgan, `false` — sessiya yoʻq. Tarmoq/server xatosida xato tashlaydi (sessiya oʻchirilmaydi).
 */
export function refreshSession(): Promise<boolean> {
  inflight ??= withAuthLock(async () => {
    try {
      const response = await authRequest("refresh");
      const body = await response.json().catch(() => null);
      if (response.ok) {
        update((body as { accessToken: string }).accessToken, "authenticated");
        return true;
      }
      if (response.status === 401 || response.status === 403) {
        update(null, "anonymous", status === "authenticated");
        return false;
      }
      throw toApiError(response.status, body);
    } catch (error) {
      if (status === "unknown" || status === "error") update(null, "error");
      throw error;
    }
  }).finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Sahifa ochilganda sessiyani tiklash. Natija `getStatus()` orqali bilinadi. */
export function restoreSession(): void {
  if (status === "unknown" || status === "error") {
    refreshSession().catch(() => {
      // Holat "error" ga oʻtgan: ekranda "qayta urinish" koʻrsatiladi
    });
  }
}

/** SMS kodni tasdiqlab kirish. Backend refresh cookie oʻrnatadi, shuning uchun qulf ichida. */
export function signIn<T extends { accessToken: string }>(phone: string, code: string): Promise<T> {
  return withAuthLock(async () => {
    const response = await authRequest("otp/verify", { phone, code });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw toApiError(response.status, body);
    const result = body as T;
    update(result.accessToken, "authenticated", true);
    channel?.postMessage("signed-in");
    return result;
  });
}

export function signOut(): Promise<void> {
  return withAuthLock(async () => {
    const response = await authRequest("logout");
    if (!response.ok) throw toApiError(response.status, await response.json().catch(() => null));
    update(null, "anonymous", true);
    channel?.postMessage("signed-out");
  });
}

// Boshqa tabdagi kirish/chiqish
channel?.addEventListener("message", (event: MessageEvent<string>) => {
  if (event.data === "signed-out") {
    update(null, "anonymous", true);
  } else if (event.data === "signed-in") {
    // Boshqa hisob boʻlishi mumkin: eski token tashlanadi
    update(null, "unknown", true);
    restoreSession();
  }
});
