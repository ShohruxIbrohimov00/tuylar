/**
 * Backend xato formati: {"error": {"code", "message", "details"}}.
 * OpenAPI bu formatni tasvirlamaydi, shuning uchun tiplar qoʻlda yozilgan.
 */
export type FieldError = { field: string; message: string; type?: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Barqaror kod (`OTP_INVALID` ...). `NETWORK` — serverga ulanib boʻlmadi, `UNKNOWN` — format boshqa. */
    readonly code: string,
    /** Backend `Accept-Language` boʻyicha tarjima qilib beradi. NETWORK/UNKNOWN da boʻsh. */
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }

  private detail(key: string): number | undefined {
    const d = this.details;
    if (d && typeof d === "object" && !Array.isArray(d)) {
      const value = (d as Record<string, unknown>)[key];
      if (typeof value === "number") return value;
    }
    return undefined;
  }

  /** 429: necha soniyadan keyin qayta urinish mumkin */
  get retryAfter() {
    return this.detail("retryAfter");
  }

  /** OTP_INVALID: qolgan urinishlar */
  get attemptsLeft() {
    return this.detail("attemptsLeft");
  }

  /** 422: xato boʻlgan maydon nomlari (camelCase) */
  get fieldNames(): string[] {
    return Array.isArray(this.details) ? (this.details as FieldError[]).map((d) => d.field) : [];
  }
}

export function toApiError(status: number, body: unknown): ApiError {
  const error = (body as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null)?.error;
  if (error && typeof error.code === "string") {
    return new ApiError(status, error.code, typeof error.message === "string" ? error.message : "", error.details);
  }
  return new ApiError(status, "UNKNOWN", "");
}

/** fetch yiqilsa (server oʻchiq, internet yoʻq, CORS) — bir xil turdagi xato */
export async function safeFetch(input: Request | string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(0, "NETWORK", "");
  }
}
