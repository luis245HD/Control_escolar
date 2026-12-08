const BASE = import.meta.env.VITE_API_URL || "/api";
const KEY = "educontrol_token";

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

// Si el servidor responde 401 (token vencido/inválido) se cierra la sesión.
export let onUnauthorized = () => {};
export const setOnUnauthorized = (fn) => (onUnauthorized = fn);

export async function api(ruta, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}${ruta}`, {
    method,
    headers: { "Content-Type": "application/json", ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && ruta !== "/auth/login") onUnauthorized();
  if (!res.ok) throw new Error(data.mensaje || `Error ${res.status}`);
  return data;
}
