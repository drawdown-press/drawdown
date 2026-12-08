// src/colorlogApi.js — thin client for the Color Log API (same origin, cookie auth).

async function req(path, opts = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON or empty */ }
  return { ok: res.ok, status: res.status, data };
}

const qs = (params) => {
  const u = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v != null && v !== "")
  );
  const s = u.toString();
  return s ? "?" + s : "";
};

export const login = (passphrase) =>
  req("/api/login", { method: "POST", body: JSON.stringify({ passphrase }) });

export const logout = () => req("/api/logout", { method: "POST" });

export const listEntries = (params = {}) => req(`/api/entries${qs(params)}`);

export const saveEntry = (entry) =>
  req("/api/entries", { method: "POST", body: JSON.stringify(entry) });

export const updateEntry = (id, entry) =>
  req(`/api/entries/${id}`, { method: "PUT", body: JSON.stringify(entry) });

export const deleteEntry = (id) =>
  req(`/api/entries/${id}`, { method: "DELETE" });

export const recall = (params = {}) => req(`/api/recall${qs(params)}`);

export const EXPORT_URL = "/api/export";
