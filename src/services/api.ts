import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";

const RAW_API_URL = import.meta.env.VITE_API_URL?.trim();

export const hasExternalApi = Boolean(RAW_API_URL);

const API_BASE_URL = (
  RAW_API_URL || (import.meta.env.DEV ? "http://localhost:3003/api" : "/api")
).replace(/\/$/, "");

export class ApiError extends Error {
  statusCode: number;
  data: any;

  constructor(message: string, statusCode: number, data?: any) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    const errorMsg = "Usuário não autenticado";
    logger.error(errorMsg, error);
    throw new Error(errorMsg);
  }
  return data.session.access_token;
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAccessToken();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && options.body && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 204) {
      return null as unknown as T;
    }

    const json = await response.json().catch(() => null);

    if (!response.ok) {
      const message = json?.error || json?.message || `Erro na requisição: ${response.statusText}`;
      logger.error(`API Error [${response.status}] ${cleanPath}:`, { error: message, status: response.status });
      throw new ApiError(message, response.status, json);
    }

    return json as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error(`Falha de conexão com a API em ${cleanPath}`, error);
    throw error;
  }
}

export const api = {
  get: <T = any>(path: string) => apiRequest<T>(path, { method: "GET" }),
  post: <T = any>(path: string, body?: any) =>
    apiRequest<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T = any>(path: string, body?: any) =>
    apiRequest<T>(path, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T = any>(path: string, body?: any) =>
    apiRequest<T>(path, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T = any>(path: string) => apiRequest<T>(path, { method: "DELETE" }),
};
