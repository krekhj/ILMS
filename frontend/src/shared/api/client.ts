import { QueryClient } from "@tanstack/react-query";
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 15000 },
    mutations: { retry: false },
  },
});
export class Failure extends Error {
  field?: string;
  token?: string;
  until?: string;
  code?: string;
}
let lastActivity = Date.now();
export const activity = () => lastActivity;
export async function api<T>(
  url: string,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch("/api/" + url, {
    method,
    headers: {
      "X-UOLP": "1",
      ...(form || !body ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && url !== "auth/login" && url !== "auth/me")
      window.dispatchEvent(new Event("expired"));
    throw Object.assign(new Failure(data.message || "Ошибка запроса"), data);
  }
  lastActivity = Date.now();
  return data;
}
