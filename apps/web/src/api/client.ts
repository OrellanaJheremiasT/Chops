// All live requests share URL resolution and error parsing. An API failure remains an error even when a demo implementation exists.
const API_BASE_URL = import.meta.env.DEV
  ? ""
  : (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

// Pages serves only static assets unless a backend URL was configured at build time.
export const demoMode = import.meta.env.PROD && !import.meta.env.VITE_API_URL?.trim();

/** Propaga el código HTTP y el detalle de un fallo de la API. */
export class ApiError extends Error {
  readonly status: number;

  /** Conserva el estado HTTP junto con el detalle recibido. */
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Envía la petición y extrae el detalle de error o el contenido JSON. */
export async function apiRequest<T>(
  path: `/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    if (response.status === 401 && !["/api/v1/auth/login", "/api/v1/auth/session"].includes(path) && typeof window !== "undefined") {
      window.dispatchEvent(new Event("chops-session-required"));
    }
    let message = `HTTP ${response.status}`;
    const body: unknown = await response.json().catch(() => null);

    if (
      body !== null &&
      typeof body === "object" &&
      "detail" in body &&
      typeof body.detail === "string"
    ) {
      message = body.detail;
    }

    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("The API did not return JSON");
  }

  return (await response.json()) as T;
}

/** Realiza una lectura cancelable usando el cliente común. */
export function apiGet<T>(
  path: `/${string}`,
  signal?: AbortSignal,
): Promise<T> {
  return apiRequest<T>(path, { method: "GET", signal });
}

/** Reúne los datos que devuelve la comprobación de salud. */
export interface HealthResponse {
  status: string;
  application: string;
  version: string;
}

/** Consulta el estado del backend. */
export async function getApiHealth(
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const health = await apiGet<HealthResponse>("/api/v1/health", signal);

  if (
    health.status !== "UP" ||
    health.application !== "Chops API" ||
    typeof health.version !== "string"
  ) {
    throw new Error("Unexpected API health response");
  }

  return health;
}
