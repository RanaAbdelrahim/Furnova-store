/* admin.js — Admin management: products (full CRUD), orders (status updates) and users (read only).
   Two layers protect this page: the server only sends admin.html to admins, and every API call below
   is re-checked on the server (protect + adminOnly middleware), so hiding buttons is never the only defence. */
(function () {
  const panel = document.getElementById("panel");
  const ORDER_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
  const state = { tab: "products", products: [], orders: [], users: [], q: "", cat: "", orderFilter: "All" };
  const $ = id => document.getElementById(id);
  const fmtDate = iso => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const errorBox = (title, err, retryId) => `<div class="empty"><h2>${title}</h2><p>${esc(err.message)}</p><button class="btn btn-primary" id="${retryId}">Try again</button></div>`;
  const toNum = v => (String(v).trim() === "" ? NaN : Number(v));

  /* a 401/403 from the API while using the page means the session ended or the role changed */
  function handleAuthError(err) {
    if (err.status === 401) { Auth.setHint(null); toast("Your session expired. Please log in again.", "error"); setTimeout(() => location.replace("login.html?next=admin.html"), 900); return true; }
    if (err.status === 403) { toast(err.message, "error"); return true; }
    return false;
  }

  /* ======================= PRODUCTS ======================= */
  async function productsView() {
    if (!state.products.length) state.products = await Api.products.list({ sort: "name" });
    const cats = [...new Set(state.products.map(p => p.category))].sort();
    $("catList").innerHTML = cats.map(c => `<option value="${esc(c)}">`).join("");
    const q = state.q.trim().toLowerCase();
    const list = state.products.filter(p => (!state.cat || p.category === state.cat) && (!q || (p.name + " " + p.category).toLowerCase().includes(q)));
    const low = state.products.filter(p => p.stock <= 5).length;
    return `<h2>Products</h2>
    <div class="stats four"><div class="stat"><b>${state.products.length}</b><span>Products</span></div><div class="stat"><b>${cats.length}</b><span>Categories</span></div>
      <div class="stat"><b>${state.products.filter(p => p.isFeatured).length}</b><span>Featured</span></div><div class="stat"><b>${low}</b><span>Low / out of stock</span></div></div>
    <div class="toolbar"><div class="grow"><input type="search" id="pSearch" placeholder="Search products…" value="${esc(state.q)}" aria-label="Search products"></div>
      <select id="pCatFilter" aria-label="Filter by category"><option value="">All categories</option>${cats.map(c => `<option ${state.cat === c ? "selected" : ""} value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
      <button class="btn btn-primary" id="addProduct">+ Add product</button></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th></th><th>Product</th><th>Price ($)</th><th>Stock</th><th>Status</th><th></th></tr></thead><tbody id="pBody">
      ${list.map(p => `<tr data-id="${p.id}"><td><img class="thumb" src="${esc(mainImage(p))}" alt=""></td>
        <td><div class="pname">${esc(p.name)}</div><div class="pcat">${esc(p.category)}</div></td>
        <td><input class="num" data-field="price" type="text" inputmode="decimal" value="${p.price}" aria-label="Price of ${esc(p.name)}"></td>
        <td><input class="num" data-field="stock" type="text" inputmode="numeric" value="${p.stock}" aria-label="Stock of ${esc(p.name)}"></td>
        <td>${p.isFeatured ? '<span class="pill feat">Featured</span> ' : ""}${p.stock === 0 ? '<span class="low">Out of stock</span>' : p.stock <= 5 ? '<span class="low">Low stock</span>' : ""}</td>
        <td><div class="actions"><button class="btn btn-primary btn-sm" data-save hidden>Save</button><button class="btn btn-outline btn-sm" data-edit>Edit</button><button class="btn btn-outline btn-sm" data-delete>Delete</button></div></td></tr>`).join("") ||
        `<tr><td colspan="6" class="muted" style="text-align:center;padding:36px">No products match.</td></tr>`}
    </tbody></table></div>`;
  }

  function wireProducts() {
    $("pSearch").addEventListener("input", e => { state.q = e.target.value; const pos = e.target.selectionStart; render(false).then(() => { const s = $("pSearch"); s.focus(); s.setSelectionRange(pos, pos); }); });
    $("pCatFilter").addEventListener("change", e => { state.cat = e.target.value; render(false); });
    $("addProduct").addEventListener("click", () => openProductDialog());
    const body = $("pBody");
    body.addEventListener("input", e => { const tr = e.target.closest("tr"); if (e.target.matches(".num")) { tr.classList.add("dirty"); tr.querySelector("[data-save]").hidden = false; } });
    body.addEventListener("click", async e => {
      const tr = e.target.closest("tr[data-id]"); if (!tr) return;
      const p = state.products.find(x => x.id === tr.dataset.id);
      if (e.target.closest("[data-edit]")) openProductDialog(p);
      if (e.target.closest("[data-delete]")) confirmDelete(p);
      if (e.target.closest("[data-save]")) {              // quick edit of price + stock
        const price = toNum(tr.querySelector('[data-field="price"]').value), stock = toNum(tr.querySelector('[data-field="stock"]').value);
        if (!(price > 0)) return toast("Price must be a number greater than 0.", "error");
        if (!Number.isInteger(stock) || stock < 0) return toast("Stock must be a whole number (0 or more).", "error");
        try { const updated = await Api.products.update(p.id, { price, stock }); Object.assign(p, updated); toast("Price and stock updated", "success"); render(false); }
        catch (err) { if (!handleAuthError(err)) toast(err.message, "error"); }
      }
    });
  }

  /* ----- add / edit dialog ----- */
  const dlg = $("productDialog"), pform = $("productForm");
  let editing = null;
  const imageLines = () => pform.images.value.split("\n").map(s => s.trim()).filter(Boolean);
  function updatePreview() { $("imgPreview").innerHTML = imageLines().map((src, i) => `<figure><img src="${esc(src)}" alt="Image ${i + 1}">${i === 0 ? "<figcaption>Main</figcaption>" : ""}</figure>`).join(""); }

  function openProductDialog(p) {
    editing = p || null;
    pform.reset(); pform.querySelectorAll(".error-msg").forEach(m => (m.textContent = "")); pform.querySelectorAll("[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
    $("pdTitle").textContent = p ? "Edit product" : "Add product";
    if (p) {
      pform.name.value = p.name; pform.category.value = p.category; pform.price.value = p.price; pform.oldPrice.value = p.oldPrice ?? ""; pform.stock.value = p.stock; pform.rating.value = p.rating;
      pform.material.value = p.material || ""; pform.colors.value = (p.colors || []).join(", ");
      pform.width.value = p.dimensions?.width ?? 0; pform.depth.value = p.dimensions?.depth ?? 0; pform.height.value = p.dimensions?.height ?? 0;
      pform.images.value = galleryImages(p).join("\n"); pform.description.value = p.description; pform.isFeatured.checked = !!p.isFeatured;
    }
    updatePreview(); dlg.showModal();
  }
  pform.images.addEventListener("input", updatePreview);

  pform.addEventListener("submit", async e => {
    e.preventDefault();
    const optNum = v => v.trim() === "" || !Number.isNaN(toNum(v)) || "Enter a number.";
    const ok = validateForm(pform, {
      name: v => v.trim().length >= 2 || "Enter the product name.",
      category: v => v.trim().length >= 2 || "Enter a category.",
      price: v => toNum(v) > 0 || "Price must be a number greater than 0.",
      oldPrice: v => v.trim() === "" || toNum(v) > toNum(pform.price.value) || "Old price must be higher than the price (or empty).",
      stock: v => (Number.isInteger(toNum(v)) && toNum(v) >= 0) || "Stock must be a whole number (0 or more).",
      rating: v => v.trim() === "" || (toNum(v) >= 0 && toNum(v) <= 5) || "Rating must be between 0 and 5.",
      width: optNum, depth: optNum, height: optNum,
      images: () => imageLines().length > 0 || "Add at least one image path or URL.",
      description: v => v.trim().length >= 10 || "Description must be at least 10 characters."
    });
    if (!ok) return;
    const images = imageLines();
    const payload = {
      name: pform.name.value.trim(), category: pform.category.value.trim(), price: toNum(pform.price.value),
      oldPrice: pform.oldPrice.value.trim() === "" ? null : toNum(pform.oldPrice.value), stock: toNum(pform.stock.value),
      rating: pform.rating.value.trim() === "" ? 0 : toNum(pform.rating.value), material: pform.material.value.trim(),
      colors: pform.colors.value.split(",").map(s => s.trim()).filter(Boolean),
      dimensions: { width: toNum(pform.width.value) || 0, depth: toNum(pform.depth.value) || 0, height: toNum(pform.height.value) || 0 },
      image: images[0], images, description: pform.description.value.trim(), isFeatured: pform.isFeatured.checked
    };
    if (!editing) payload.popularity = 50; // new products start in the middle of the "Most popular" ranking
    const btn = $("pdSubmit"); btn.disabled = true;
    try {
      if (editing) { const updated = await Api.products.update(editing.id, payload); Object.assign(editing, updated); toast("Product updated", "success"); }
      else { const created = await Api.products.create(payload); state.products.push(created); toast("Product added", "success"); }
      dlg.close(); render(false);
    } catch (err) {
      if (handleAuthError(err)) return;
      const errors = {}; Object.entries(err.errors || {}).forEach(([k, v]) => { errors[k.startsWith("image") ? "images" : k] = v; });
      if (!showFieldErrors(pform, errors)) toast(err.message, "error"); else toast("Please fix the highlighted fields", "error");
    } finally { btn.disabled = false; }
  });

  /* ----- delete ----- */
  const cdlg = $("confirmDialog"); let toDelete = null;
  function confirmDelete(p) { toDelete = p; $("cdText").textContent = `"${p.name}" will be removed from the store permanently. Past orders keep their own copy of the product details.`; cdlg.showModal(); }
  $("cdYes").addEventListener("click", async () => {
    try { await Api.products.remove(toDelete.id); state.products = state.products.filter(x => x.id !== toDelete.id); cdlg.close(); toast("Product deleted", "success"); render(false); }
    catch (err) { cdlg.close(); if (err.status === 404) { state.products = state.products.filter(x => x.id !== toDelete.id); render(false); } if (!handleAuthError(err)) toast(err.message, "error"); }
  });
  document.querySelectorAll("dialog [data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));

  /* ======================= ORDERS ======================= */
  async function ordersView() {
    state.orders = await Api.orders.all();
    const count = s => state.orders.filter(o => s === "All" || o.orderStatus === s).length;
    const list = state.orders.filter(o => state.orderFilter === "All" || o.orderStatus === state.orderFilter);
    return `<h2>Orders</h2>
    <div class="stats four">${["Pending", "Processing", "Shipped", "Delivered"].map(s => `<div class="stat"><b>${count(s)}</b><span>${s}</span></div>`).join("")}</div>
    <div class="filters" role="group" aria-label="Filter orders">${["All", ...ORDER_STATUSES].map(s => `<button class="chip" data-filter="${s}" aria-pressed="${state.orderFilter === s}">${s} (${count(s)})</button>`).join("")}</div>
    ${list.length ? list.map(o => `<article class="order" data-id="${o.id}"><div class="order-head">
        <div class="grow"><strong>${esc(o.orderNumber)}</strong><small>Placed ${fmtDate(o.createdAt)}</small></div>
        <div class="cust"><small>Customer</small><strong>${esc(o.user ? o.user.fullName : "Deleted user")}</strong>${o.user ? `<small>${esc(o.user.email)}</small>` : ""}</div>
        <div><small>Total</small><strong>${money(o.totalPrice)}</strong></div>
        <span class="status ${o.orderStatus}">${o.orderStatus}</span>
        <select class="sel-sm" data-status aria-label="Change status of ${esc(o.orderNumber)}">${ORDER_STATUSES.map(s => `<option ${s === o.orderStatus ? "selected" : ""}>${s}</option>`).join("")}</select>
        <button class="btn btn-outline btn-sm" data-toggle aria-expanded="false">Details</button></div>
      <div class="order-body" hidden>${o.items.map(i => `<div class="o-item"><img src="${esc(i.image)}" alt=""><div class="grow"><strong>${esc(i.name)}</strong><br><span class="muted">Qty ${i.quantity} × ${money(i.price)}${i.color ? " · " + esc(i.color) : ""}</span></div><strong>${money(i.price * i.quantity)}</strong></div>`).join("")}
        <div class="o-foot"><span>Ship to: <b>${esc(o.shippingAddress.fullName)}</b>, ${esc(o.shippingAddress.address)}, ${esc(o.shippingAddress.city)} · ${esc(o.shippingAddress.phone)}<br>Payment: ${esc(o.paymentMethod)}</span>
          <span>Subtotal ${money(o.subtotal)} · Shipping ${o.shippingCost ? money(o.shippingCost) : "Free"} · <b>Total ${money(o.totalPrice)}</b></span></div></div></article>`).join("")
      : `<div class="empty"><h2>No orders</h2><p>${state.orders.length ? "No orders with this status." : "Orders placed by customers will appear here."}</p></div>`}`;
  }
  function wireOrders() {
    panel.querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { state.orderFilter = b.dataset.filter; render(true); }));
    panel.querySelectorAll("[data-toggle]").forEach(b => b.addEventListener("click", () => {
      const body = b.closest(".order").querySelector(".order-body"), open = body.hidden; body.hidden = !open; b.setAttribute("aria-expanded", open); b.textContent = open ? "Hide" : "Details";
    }));
    panel.querySelectorAll("[data-status]").forEach(sel => sel.addEventListener("change", async () => {
      const id = sel.closest(".order").dataset.id, order = state.orders.find(o => o.id === id), previous = order.orderStatus;
      sel.disabled = true;
      try { await Api.orders.setStatus(id, sel.value); toast(`${order.orderNumber} is now ${sel.value}`, "success"); state.products = []; /* stock may have changed (cancellations restock) */ render(true); }
      catch (err) { sel.value = previous; sel.disabled = false; if (!handleAuthError(err)) toast(err.message, "error"); }
    }));
  }

  /* ======================= USERS ======================= */
  async function usersView() {
    state.users = await Api.auth.users();
    const q = state.q.trim().toLowerCase();
    const list = state.users.filter(u => !q || (u.fullName + " " + u.email).toLowerCase().includes(q));
    return `<h2>Users</h2>
    <div class="stats four"><div class="stat"><b>${state.users.length}</b><span>Registered users</span></div><div class="stat"><b>${state.users.filter(u => u.role === "admin").length}</b><span>Admins</span></div></div>
    <div class="toolbar"><div class="grow"><input type="search" id="uSearch" placeholder="Search by name or email…" value="${esc(state.q)}" aria-label="Search users"></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th></tr></thead><tbody>
      ${list.map(u => `<tr><td class="pname">${esc(u.fullName)}</td><td>${esc(u.email)}</td><td>${esc(u.phone)}</td><td><span class="pill ${u.role}">${u.role}</span></td><td>${fmtDate(u.createdAt)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted" style="text-align:center;padding:36px">No users match.</td></tr>`}
    </tbody></table></div>`;
  }
  function wireUsers() {
    $("uSearch").addEventListener("input", e => { state.q = e.target.value; const pos = e.target.selectionStart; render(false).then(() => { const s = $("uSearch"); s.focus(); s.setSelectionRange(pos, pos); }); });
  }

  /* ======================= shell ======================= */
  const views = { products: [productsView, wireProducts], orders: [ordersView, wireOrders], users: [usersView, wireUsers] };
  async function render(fresh) {
    const [view, wire] = views[state.tab];
    try { panel.innerHTML = await view(); wire(); }
    catch (err) {
      if (handleAuthError(err)) return;
      panel.innerHTML = errorBox("Couldn't load this section", err, "retry"); $("retry").addEventListener("click", () => render(true));
    }
  }
  function show(tab) {
    if (!views[tab]) tab = "products";
    if (tab !== state.tab) state.q = "";
    state.tab = tab; history.replaceState(null, "", "#" + tab);
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === tab));
    return render(true);
  }
  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => show(b.dataset.tab)));
  $("logoutBtn").addEventListener("click", async () => { await Auth.logout(); toast("You have been logged out", "success"); setTimeout(() => location.href = "login.html", 700); });

  (async function init() {
    const me = await Auth.require({ admin: true });   // not logged in -> login page
    if (!me) return;
    if (me.denied) {                                  // logged in, but not an admin
      document.getElementById("adminRoot").innerHTML = `<div class="empty admin-denied"><h2>403 — Access denied</h2><p>Your account (${esc(me.email)}) is not an administrator.</p><a class="btn btn-primary" href="index.html">Back to the store</a></div>`;
      return;
    }
    $("miniName").textContent = me.fullName; $("miniEmail").textContent = me.email; $("avatar").textContent = me.fullName.trim()[0].toUpperCase();
    show(location.hash.slice(1));
  })();
})();
