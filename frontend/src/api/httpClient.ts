import { offlineFallbackRouter, OfflineHttpError } from "./offlineFallback";

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly field?: string;

  constructor(message: string, statusCode: number, errorCode: string, field?: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.field = field;
  }
}

export type ConnectionMode = "live" | "offline";

interface EnvelopeSuccess<T> {
  success: true;
  data: T;
}

interface EnvelopeError {
  success: false;
  error?: {
    code?: string;
    message?: string;
    details?: { field?: string };
  };
}

/**
 * Encapsulated HTTP client handling base URL, token injection, timeouts,
 * live Flask backend communication, and automatic local fallback when opened standalone.
 */
export class HttpClient {
  private readonly baseUrl: string;
  private tokenProvider: () => string | null;
  private mode: ConnectionMode = "live";
  private readonly modeListeners = new Set<(mode: ConnectionMode) => void>();

  constructor(baseUrl: string, tokenProvider: () => string | null) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.tokenProvider = tokenProvider;
  }

  public getConnectionMode(): ConnectionMode {
    return this.mode;
  }

  public subscribeConnectionMode(listener: (mode: ConnectionMode) => void): () => void {
    this.modeListeners.add(listener);
    listener(this.mode);
    return () => {
      this.modeListeners.delete(listener);
    };
  }

  private setMode(next: ConnectionMode): void {
    if (this.mode !== next) {
      this.mode = next;
      this.modeListeners.forEach((fn) => fn(next));
    }
  }

  public setTokenProvider(provider: () => string | null): void {
    this.tokenProvider = provider;
  }

  public get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
    const queryString = this.buildQuery(query);
    return this.request<T>("GET", `${path}${queryString}`);
  }

  public post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  public put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", path, body);
  }

  public patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }

  public delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  private buildQuery(query?: Record<string, string | number | undefined>): string {
    if (!query) return "";
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") {
        params.set(key, String(value));
      }
    }
    const serialized = params.toString();
    return serialized ? `?${serialized}` : "";
  }

  private executeOffline<T>(method: string, path: string, body: unknown, token: string | null): T {
    this.setMode("offline");
    try {
      return offlineFallbackRouter.handle<T>(method, path, body, token);
    } catch (err) {
      if (err instanceof OfflineHttpError) {
        throw new ApiError(err.message, err.statusCode, err.errorCode);
      }
      throw err;
    }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    const token = this.tokenProvider();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    // If token is already an offline-mode token, keep offline session consistent
    if (token && token.startsWith("offline-token-")) {
      return this.executeOffline<T>(method, path, body, token);
    }

    const controller = new AbortController();
    const timeoutMs = window.location.protocol === "file:" ? 1800 : 12000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | EnvelopeSuccess<T>
        | EnvelopeError
        | null;

      this.setMode("live");

      if (!response.ok || !payload || !payload.success) {
        const errObj = payload && !payload.success ? payload.error : undefined;
        throw new ApiError(
          errObj?.message || `Request failed with status ${response.status}.`,
          response.status,
          errObj?.code || "REQUEST_FAILED",
          errObj?.details?.field
        );
      }

      return payload.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      // Backend server unreachable (e.g., opened index.html directly via file://):
      // seamlessly fall back to encapsulated localStorage domain engine.
      return this.executeOffline<T>(method, path, body, token);
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured) return configured;
  if (
    typeof window !== "undefined" &&
    (window.location.origin.includes(":5000") || window.location.origin.includes("127.0.0.1:5000"))
  ) {
    return `${window.location.origin}/api/v1`;
  }
  return "http://127.0.0.1:5000/api/v1";
}

const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_STORAGE_KEY = "govilink_auth_token";

export const tokenStore = {
  get(): string | null {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  },
  set(token: string): void {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  },
  clear(): void {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  },
};

export const httpClient = new HttpClient(API_BASE_URL, () => tokenStore.get());
