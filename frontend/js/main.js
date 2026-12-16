/* main.js — shared helpers: storage, theme, header/footer, toasts, form validation. */
const Store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
};
const money = n => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
/* escape text before putting it into innerHTML (product names, addresses… come from the database) */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- theme (raw string in localStorage, same key used by the landing page) ---------- */
function getTheme() { try { return localStorage.getItem("fs_theme") || "dark"; } catch { return "dark"; } }
function setTheme(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem("fs_theme", t); } catch { } }
function toggleTheme() { setTheme(getTheme() === "dark" ? "light" : "dark"); }
document.documentElement.dataset.theme = getTheme();

/* ---------- toasts ---------- */
function toast(msg, type = "info") {
  let root = document.getElementById("toastRoot");
  if (!root) { root = document.createElement("div"); root.id = "toastRoot"; root.setAttribute("aria-live", "polite"); document.body.appendChild(root); }
  const t = document.createElement("div"); t.className = "toast " + type; t.textContent = msg; root.appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 3000);
}

/* ---------- form validation: rules = { fieldName: value => true | "error message" } ---------- */
function validateForm(form, rules) {
  let ok = true;
  Object.entries(rules).forEach(([name, rule]) => {
    const el = form.elements[name]; if (!el) return;
    const value = el.type === "checkbox" ? el.checked : el.value;
    const res = rule(value, form);
    const holder = el.closest(".field") || el.parentElement;
    let msg = holder.querySelector(".error-msg");
    if (!msg) { msg = document.createElement("small"); msg.className = "error-msg"; msg.id = name + "-err"; holder.appendChild(msg); }
    if (res === true) { msg.textContent = ""; el.removeAttribute("aria-invalid"); holder.classList.remove("invalid"); }
    else { msg.textContent = res; el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", msg.id); holder.classList.add("invalid"); ok = false; }
  });
  const firstBad = form.querySelector("[aria-invalid='true']"); if (firstBad) firstBad.focus();
  return ok;
}
/* Show error messages sent by the backend ({ fieldName: "message" }) under the matching form inputs.
   "map" renames backend keys to input names, e.g. { "shippingAddress.city": "city" }. Returns true if any field was marked. */
function showFieldErrors(form, errors = {}, map = {}) {
  let any = false;
  Object.entries(errors).forEach(([key, message]) => {
    const name = map[key] || key.split(".").pop();
    const el = form.elements[name]; if (!el) return;
    const holder = el.closest(".field") || el.parentElement;
    let msg = holder.querySelector(".error-msg");
    if (!msg) { msg = document.createElement("small"); msg.className = "error-msg"; msg.id = name + "-err"; holder.appendChild(msg); }
    msg.textContent = message; el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", msg.id); holder.classList.add("invalid"); any = true;
  });
  const firstBad = form.querySelector("[aria-invalid='true']"); if (firstBad) firstBad.focus();
  return any;
}
/* a broken product image shows a neutral placeholder instead of a broken-image icon */
document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName === "IMG" && !img.dataset.fallback) { img.dataset.fallback = "1"; img.src = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#777"/><text x="40" y="45" font-size="9" text-anchor="middle" fill="#eee" font-family="sans-serif">No image</text></svg>'); }
}, true);
function bindPasswordToggles(scope = document) {
  scope.querySelectorAll("[data-toggle-pw]").forEach(btn => btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.togglePw); const show = input.type === "password";
    input.type = show ? "text" : "password"; btn.textContent = show ? "Hide" : "Show"; btn.setAttribute("aria-pressed", show);
  }));
}

/* ---------- shared header & footer (inner pages only) ---------- */
const PAGE_LINKS = [["index.html", "Home", "home"], ["shop.html", "Shop", "shop"], ["cart.html", "Cart", "cart"], ["dashboard.html", "My Account", "dashboard"]];
const moonIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;

/* links inside the header <nav>; they depend on whether somebody is logged in (and on their role) */
function navLinksHtml(user, page) {
  const links = [...PAGE_LINKS];
  if (user && user.role === "admin") links.push(["admin.html", "Admin", "admin"]);
  return links.map(([h, t, k]) => `<a href="${h}" ${page === k ? 'aria-current="page"' : ""}>${t}${k === "cart" ? '<span class="badge" data-cart-count hidden>0</span>' : ""}</a>`).join("") +
    (user ? "" : `<a href="login.html" ${page === "login" ? 'aria-current="page"' : ""}>Login</a><a class="btn btn-primary btn-sm" href="register.html">Register</a>`);
}
function refreshNav(user) { const nav = document.getElementById("mainNav"); if (nav) { nav.innerHTML = navLinksHtml(user, document.body.dataset.page); updateCartBadge(); } }

function updateCartBadge() {
  const n = (typeof Cart !== "undefined" ? Cart.count() : 0);
  document.querySelectorAll("[data-cart-count]").forEach(b => { b.textContent = n; b.hidden = n === 0; });
}
function renderChrome() {
  const page = document.body.dataset.page;
  const hdr = document.getElementById("site-header");
  if (hdr) {
    const user = Auth.hint();
    hdr.outerHTML = `<header class="site-header"><div class="container nav">
      <a class="brand" href="index.html">Furnova</a>
      <button class="nav-toggle" aria-label="Toggle menu" aria-expanded="false" aria-controls="mainNav"><span></span><span></span><span></span></button>
      <nav id="mainNav" class="nav-links" aria-label="Main">
        ${navLinksHtml(user, page)}
      </nav>
      <button class="icon-btn theme-btn" aria-label="Switch light/dark theme" data-theme-toggle>${moonIcon}</button>
    </div></header>`;
  }
  const ftr = document.getElementById("site-footer");
  if (ftr) ftr.outerHTML = `<footer class="site-footer"><div class="container foot-grid">
      <div><a class="brand" href="index.html">Furnova</a><p class="muted">Thoughtfully made furniture for calm, lived-in homes.</p></div>
      <div><h4>Explore</h4><a href="shop.html">Shop all</a><a href="cart.html">Cart</a><a href="dashboard.html">My account</a></div>
      <div><h4>Account</h4><a href="login.html">Login</a><a href="register.html">Create account</a><a href="index.html#about">About us</a></div>
      <div><h4>Contact</h4><p class="muted">570 055777<br>Chuodori, Japan<br>hello@maison-furniture.com</p></div>
    </div><div class="foot-bar"><div class="container">© 2026 Maison Furniture. All rights reserved.</div></div></footer>`;
  document.querySelectorAll("[data-theme-toggle]").forEach(b => b.addEventListener("click", toggleTheme));
  const toggle = document.querySelector(".nav-toggle"), nav = document.getElementById("mainNav");
  if (toggle) toggle.addEventListener("click", () => { const open = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", open); });
  updateCartBadge();
  /* the header was drawn from the saved hint; confirm it with the server and fix it if it changed */
  const before = Auth.hint();
  if (before && !["dashboard", "admin"].includes(page)) Auth.sync().then(u => { if (!u || u.role !== before.role) refreshNav(u); });
}
document.addEventListener("DOMContentLoaded", renderChrome);

/* ---------- wishlist (shared) ---------- */
const Wishlist = {
  ids() { return Store.get("fs_wishlist", []).filter(id => typeof id === "string"); }, // ignores Phase 1 numeric ids
  has(id) { return this.ids().includes(id); },
  toggle(id) { const ids = this.ids(); const i = ids.indexOf(id); i >= 0 ? ids.splice(i, 1) : ids.push(id); Store.set("fs_wishlist", ids); return i < 0; }
};

/* ---------- shared product card + global add-to-cart / wishlist handlers ---------- */
function productCard(p) {
  const out = p.stock === 0, sale = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return `<article class="card">
    <a class="card-img" href="product-details.html?id=${p.id}" aria-label="View ${esc(p.name)}">
      <img src="${esc(mainImage(p))}" alt="${esc(p.name)}" loading="lazy">
      ${out ? '<span class="tag out">Out of stock</span>' : sale ? `<span class="tag">-${sale}%</span>` : ""}
    </a>
    <button class="wish" data-wish="${p.id}" aria-pressed="${Wishlist.has(p.id)}" aria-label="Save ${esc(p.name)} to wishlist">${Wishlist.has(p.id) ? "♥" : "♡"}</button>
    <div class="card-body">
      <span class="cat">${esc(p.category)}</span><h3>${esc(p.name)}</h3>
      <div class="rating">${renderStars(p.rating)} <span>${p.rating} (${p.reviews})</span></div>
      <div class="price">${money(p.price)}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}</div>
      <div class="card-actions">
        <a class="btn btn-outline btn-sm" href="product-details.html?id=${p.id}">View Details</a>
        <button class="btn btn-primary btn-sm" data-add="${p.id}" ${out ? "disabled" : ""}>${out ? "Sold out" : "Add to Cart"}</button>
      </div>
    </div></article>`;
}
document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) { const p = getProduct(add.dataset.add); if (p && Cart.add(p.id, 1, (p.colors || [])[0] || null)) toast(`${p.name} added to cart`, "success"); else toast("This item is out of stock", "error"); }
  const w = e.target.closest("[data-wish]");
  if (w) {
    const id = w.dataset.wish, on = Wishlist.toggle(id);
    document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => { b.setAttribute("aria-pressed", on); if (b.classList.contains("wish")) b.textContent = on ? "♥" : "♡"; });
    toast(on ? "Saved to wishlist" : "Removed from wishlist");
    document.dispatchEvent(new CustomEvent("wishlist-changed"));
  }
});
