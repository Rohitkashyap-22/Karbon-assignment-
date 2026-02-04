const API_BASE = import.meta.env.VITE_API_URL
  ? String(import.meta.env.VITE_API_URL).replace(/\/$/, "")
  : "";
const API = API_BASE + "/api";

function getToken() {
  return localStorage.getItem("splitmint_token");
}

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const authApi = {
  register: (body) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
};

export const groupsApi = {
  list: () => request("/groups"),
  get: (id) => request("/groups/" + id),
  create: (body) =>
    request("/groups", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) =>
    request("/groups/" + id, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request("/groups/" + id, { method: "DELETE" }),
  addParticipant: (id, body) =>
    request("/groups/" + id + "/participants", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateParticipant: (groupId, pid, body) =>
    request("/groups/" + groupId + "/participants/" + pid, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  removeParticipant: (groupId, pid) =>
    request("/groups/" + groupId + "/participants/" + pid, {
      method: "DELETE",
    }),
};

export const expensesApi = {
  list: (params) => {
    const q = new URLSearchParams(params).toString();
    return request("/expenses" + (q ? "?" + q : ""));
  },
  get: (id) => request("/expenses/" + id),
  create: (body) =>
    request("/expenses", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) =>
    request("/expenses/" + id, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request("/expenses/" + id, { method: "DELETE" }),
};

export const balanceApi = {
  group: (groupId) => request("/balance/group/" + groupId),
  summary: () => request("/balance/summary"),
};
