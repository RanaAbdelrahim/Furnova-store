/* ==========================================================
   api.js — the ONLY file that talks to the backend (via fetch).
   Every page calls these helpers instead of writing fetch() itself.
   ========================================================== */

/* Where is the API?
   - Site opened through the backend (http://localhost:5000)  -> same origin, so just "/api".
   - Site opened from another dev server (e.g. Live Server :5500) -> call the backend on port 5000.
   To use another backend address, set  window.API_BASE = "https://my-server/api"  before this script. */
const API_BASE = window.API_BASE || (["5000", ""].includes(location.port) ? "/api" : `${location.protocol}//${location.hostname}:5000/api`);

class ApiError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors || {}; }
}

/* request("/products", { method, body, params }) -> parsed JSON, or throws ApiError.
   credentials:"include" makes the browser send/receive the HttpOnly login cookie. */
async function request(path, { method = "GET", body, params } = {}) {
  let url = API_BASE + path;
  if (params) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") qs.set(k, v); });
    if ([...qs].length) url += "?" + qs;
  }
  let res;
  try {
    res = await fetch(url, {
      method, credentials: "include",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    // Network failure: server is down / unreachable. Status 0 lets pages show a friendly message.
    throw new ApiError(0, "Cannot reach the server. Please check that the backend is running and try again.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }
  if (!res.ok) throw new ApiError(res.status, (data && data.message) || `Request failed (${res.status}).`, data && data.errors);
  return data;
}

/* ---------- product cache: every product the page has loaded, by id (used by the cart & "add to cart" buttons) ---------- */
const ProductCache = new Map();
const remember = (list) => { [].concat(list).forEach(p => p && p.id && ProductCache.set(p.id, p)); return list; };

const Api = {
  products: {
    list: (params) => request("/products", { params }).then(remember),
    categories: () => request("/products/categories"),
    get: (id) => request(`/products/${encodeURIComponent(id)}`).then(remember),
    related: (id) => request(`/products/${encodeURIComponent(id)}/related`).then(remember),
    create: (data) => request("/products", { method: "POST", body: data }),
    update: (id, data) => request(`/products/${id}`, { method: "PUT", body: data }),
    remove: (id) => request(`/products/${id}`, { method: "DELETE" })
  },
  auth: {
    register: (data) => request("/auth/register", { method: "POST", body: data }),
    login: (data) => request("/auth/login", { method: "POST", body: data }),
    logout: () => request("/auth/logout", { method: "POST" }),
    me: () => request("/auth/me"),
    updateMe: (data) => request("/auth/me", { method: "PUT", body: data }),
    users: () => request("/auth/users")
  },
  orders: {
    mine: () => request("/orders"),
    get: (id) => request(`/orders/${id}`),
    create: (data) => request("/orders", { method: "POST", body: data }),
    all: (params) => request("/orders/admin/all", { params }),
    setStatus: (id, orderStatus) => request(`/orders/${id}/status`, { method: "PUT", body: { orderStatus } })
  }
};

/* ---------- who is logged in? ----------
   The real login proof is the HttpOnly cookie (JavaScript cannot read it).
   "fs_user" in localStorage is only a UI hint (name/email/role) so the header can render instantly;
   Auth.sync() re-checks it with the server (/api/auth/me) and corrects it. */
const Auth = {
  hint() { try { return JSON.parse(localStorage.getItem("fs_user")); } catch { return null; } },
  setHint(user) { try { user ? localStorage.setItem("fs_user", JSON.stringify({ id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role })) : localStorage.removeItem("fs_user"); } catch { /* storage unavailable */ } },
  /* Returns the current user (or null) and refreshes the hint. If the server cannot be reached, the hint is kept. */
  async sync() {
    try { const { user } = await Api.auth.me(); this.setHint(user); return user; }
    catch (err) { if (err.status === 401) { this.setHint(null); return null; } return this.hint(); }
  },
  /* For protected pages: returns the user, or redirects to the login page. */
  async require({ admin = false } = {}) {
    const user = await this.sync();
    if (!user) { location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.hash)); return null; }
    if (admin && user.role !== "admin") return { ...user, denied: true };
    return user;
  },
  async logout() { try { await Api.auth.logout(); } catch { /* cookie may already be gone */ } this.setHint(null); }
};
