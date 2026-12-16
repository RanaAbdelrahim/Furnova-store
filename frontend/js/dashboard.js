/* dashboard.js — customer account area. Account info comes from /api/auth/me, orders from /api/orders.
   Saved addresses and the wishlist stay in this browser's localStorage (they are not part of the Phase 2 API). */
(function () {
  const panel = document.getElementById("panel");
  let me = null;            // current user (from the API)
  let orders = [];          // the user's orders, already shaped for the views below
  let filter = "All";

  /* order status groups used by the filter chips */
  const GROUPS = {
    All: () => true,
    Active: o => ["Pending", "Processing"].includes(o.status),
    Shipped: o => o.status === "Shipped",
    Delivered: o => o.status === "Delivered",
    Cancelled: o => o.status === "Cancelled"
  };
  const isOpen = o => !["Delivered", "Cancelled"].includes(o.status);

  /* API order  ->  the shape the views use */
  const shapeOrder = o => ({
    id: o.orderNumber, rawId: o.id, date: o.createdAt.slice(0, 10), status: o.orderStatus,
    items: o.items.map(i => ({ id: i.product, name: i.name, qty: i.quantity, price: i.price, image: i.image, color: i.color })),
    address: `${o.shippingAddress.address}, ${o.shippingAddress.city}`, phone: o.shippingAddress.phone,
    subtotal: o.subtotal, shipping: o.shippingCost, total: o.totalPrice, payment: o.paymentMethod
  });

  /* saved addresses: per user, in localStorage */
  const addrKey = () => "fs_addresses_" + (me ? me.id : "guest");
  const addresses = () => Store.get(addrKey(), []);

  function header() {
    document.getElementById("miniName").textContent = me.fullName; document.getElementById("miniEmail").textContent = me.email;
    document.getElementById("avatar").textContent = (me.fullName || "?").trim()[0].toUpperCase();
    document.getElementById("wlCount").textContent = Wishlist.ids().length;
  }

  const views = {
    overview() {
      const live = orders.filter(o => o.status !== "Cancelled");
      return `<h2>Hello, ${esc(me.fullName.split(" ")[0])} 👋</h2>
      <div class="stats"><div class="stat"><b>${orders.length}</b><span>Total orders</span></div><div class="stat"><b>${orders.filter(isOpen).length}</b><span>Active orders</span></div>
        <div class="stat"><b>${Wishlist.ids().length}</b><span>Saved products</span></div><div class="stat"><b>${money(live.reduce((s, x) => s + x.total, 0))}</b><span>Total spent</span></div></div>
      <div class="box"><h3>Latest order</h3>${orders[0] ? `<p><strong>${esc(orders[0].id)}</strong> · ${orders[0].date} · <span class="status ${orders[0].status}">${orders[0].status}</span></p><p class="muted">${orders[0].items.map(i => `${i.qty} × ${esc(i.name)}`).join(", ")}</p>` : "<p class='muted'>No orders yet.</p>"}
        <button class="btn btn-outline btn-sm" data-go="orders">View all orders</button></div>
      <div class="box"><h3>Account details</h3><p class="muted">${esc(me.email)}<br>${esc(me.phone || "No phone added")}</p><button class="btn btn-outline btn-sm" data-go="profile">Edit information</button>
        ${me.role === "admin" ? ` <a class="btn btn-primary btn-sm" href="admin.html">Open admin panel</a>` : ""}</div>`;
    },
    profile() {
      return `<h2>Personal information</h2><form class="box" id="profileForm" novalidate style="max-width:560px">
        <div class="field"><label for="pName">Full name</label><input id="pName" name="fullName" type="text" value="${esc(me.fullName)}"></div>
        <div class="field"><label for="pEmail">Email address</label><input id="pEmail" name="pEmail" type="email" value="${esc(me.email)}" readonly aria-describedby="emailHelp"><small id="emailHelp" class="muted">Your email is your login and cannot be changed here.</small></div>
        <div class="field"><label for="pPhone">Phone number</label><input id="pPhone" name="phone" type="tel" value="${esc(me.phone || "")}"></div>
        <button class="btn btn-primary" type="submit">Save changes</button></form>`;
    },
    orders() {
      const list = orders.filter(GROUPS[filter]);
      return `<h2>My orders</h2><div class="filters" role="group" aria-label="Filter orders">${Object.keys(GROUPS).map(g => `<button class="chip" data-filter="${g}" aria-pressed="${filter === g}">${g} (${orders.filter(GROUPS[g]).length})</button>`).join("")}</div>
      ${list.length ? list.map(o => `<article class="order"><div class="order-head"><div class="grow"><strong>${esc(o.id)}</strong><small>Placed ${o.date}</small></div><div><small>Total</small><strong>${money(o.total)}</strong></div>
        <span class="status ${o.status}">${o.status}</span><button class="btn btn-outline btn-sm" data-toggle-order="${o.rawId}" aria-expanded="false">Details</button></div>
        <div class="order-body" id="body-${o.rawId}" hidden>${o.items.map(i => `<div class="o-item"><img src="${esc(i.image)}" alt=""><div class="grow"><a href="product-details.html?id=${i.id}"><strong>${esc(i.name)}</strong></a><br><span class="muted">Qty ${i.qty}${i.color ? " · " + esc(i.color) : ""}</span></div><strong>${money(i.price * i.qty)}</strong></div>`).join("")}
        <div class="o-foot"><span>Delivery to: <b>${esc(o.address)}</b> · ${esc(o.phone)}<br>Payment: ${esc(o.payment)}</span><span>Subtotal ${money(o.subtotal)} · Shipping ${o.shipping ? money(o.shipping) : "Free"} · <b>Total ${money(o.total)}</b></span></div></div></article>`).join("")
        : `<div class="empty"><h2>${orders.length ? `No ${filter.toLowerCase()} orders` : "No orders yet"}</h2><p>${orders.length ? "Orders in this status will appear here." : "When you place an order it will appear here."}</p>${orders.length ? "" : '<a class="btn btn-primary" href="shop.html">Start shopping</a>'}</div>`}`;
    },
    addresses() {
      const list = addresses();
      return `<h2>Saved addresses</h2>${list.length ? `<div class="addr-grid">${list.map(a => `<div class="addr">${a.def ? '<span class="def">DEFAULT</span>' : ""}<h3>${esc(a.label)}</h3><p class="muted">${esc(a.text)}</p>
        ${a.def ? "" : `<button class="link-btn" data-default-addr="${a.id}">Make default</button> · `}<button class="link-btn" data-del-addr="${a.id}">Remove</button></div>`).join("")}</div>` : `<p class="muted">You have no saved addresses yet.</p>`}
      <form class="box" id="addrForm" novalidate style="margin-top:24px;max-width:560px"><h3>Add a new address</h3>
        <div class="field"><label for="aLabel">Label</label><input id="aLabel" name="aLabel" type="text" placeholder="e.g. Parents' house"></div>
        <div class="field"><label for="aText">Full address</label><input id="aText" name="aText" type="text" placeholder="Street, city"></div>
        <button class="btn btn-primary" type="submit">Save address</button></form>`;
    },
    async wishlist() {
      const ids = Wishlist.ids();
      let items = [];
      if (ids.length) { try { items = await Api.products.list({ ids: ids.join(",") }); } catch (err) { return `<h2>Wishlist</h2><div class="empty"><h2>Couldn't load your wishlist</h2><p>${esc(err.message)}</p></div>`; } }
      return `<h2>Wishlist</h2>${items.length ? `<div class="wl-grid">${items.map(productCard).join("")}</div>` : `<div class="empty"><h2>Nothing saved yet</h2><p>Tap the heart on any product to save it here.</p><a class="btn btn-primary" href="shop.html">Browse products</a></div>`}`;
    }
  };

  async function show(tab, push = true) {
    if (!views[tab]) tab = "overview";
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === tab));
    panel.innerHTML = await views[tab]();
    if (push) history.replaceState(null, "", "#" + tab);
    header(); wire(tab);
  }

  function wire() {
    panel.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => show(b.dataset.go)));
    panel.querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => { filter = b.dataset.filter; show("orders"); }));
    panel.querySelectorAll("[data-toggle-order]").forEach(b => b.addEventListener("click", () => {
      const body = document.getElementById("body-" + b.dataset.toggleOrder), open = body.hidden; body.hidden = !open; b.setAttribute("aria-expanded", open); b.textContent = open ? "Hide" : "Details";
    }));
    const pf = document.getElementById("profileForm");
    if (pf) pf.addEventListener("submit", async e => {
      e.preventDefault();
      if (!validateForm(pf, { fullName: v => v.trim().length >= 3 || "Enter your full name.", phone: v => /^\+?[\d\s-]{8,15}$/.test(v.trim()) || "Enter a valid phone number." })) return;
      const btn = pf.querySelector("[type=submit]"); btn.disabled = true;
      try {
        const { user } = await Api.auth.updateMe({ fullName: pf.fullName.value.trim(), phone: pf.phone.value.trim() });
        me = user; Auth.setHint(user); header(); toast("Profile updated", "success");
      } catch (err) { if (!showFieldErrors(pf, err.errors)) toast(err.message, "error"); }
      finally { btn.disabled = false; }
    });
    const af = document.getElementById("addrForm");
    if (af) af.addEventListener("submit", e => {
      e.preventDefault();
      if (!validateForm(af, { aLabel: v => v.trim().length >= 2 || "Give this address a label.", aText: v => v.trim().length >= 8 || "Enter the full address." })) return;
      const list = addresses();
      Store.set(addrKey(), [...list, { id: Date.now(), label: af.aLabel.value.trim(), text: af.aText.value.trim(), def: list.length === 0 }]); toast("Address saved", "success"); show("addresses");
    });
    panel.querySelectorAll("[data-del-addr]").forEach(b => b.addEventListener("click", () => {
      const list = addresses().filter(a => a.id != b.dataset.delAddr); if (list.length && !list.some(a => a.def)) list[0].def = true;
      Store.set(addrKey(), list); toast("Address removed"); show("addresses");
    }));
    panel.querySelectorAll("[data-default-addr]").forEach(b => b.addEventListener("click", () => {
      Store.set(addrKey(), addresses().map(a => ({ ...a, def: a.id == b.dataset.defaultAddr }))); toast("Default address updated", "success"); show("addresses");
    }));
  }

  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => show(b.dataset.tab)));
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await Auth.logout(); toast("You have been logged out", "success"); setTimeout(() => location.href = "login.html", 700);
  });
  document.addEventListener("wishlist-changed", () => { const t = document.querySelector("[data-tab][aria-selected='true']")?.dataset.tab; if (t === "wishlist") show("wishlist", false); else header(); });
  addEventListener("hashchange", () => show(location.hash.slice(1), false));

  (async function init() {
    panel.innerHTML = `<p class="muted">Loading your account…</p>`;
    me = await Auth.require();                       // not logged in -> redirected to login.html
    if (!me) return;
    try { orders = (await Api.orders.mine()).map(shapeOrder); }
    catch (err) {
      if (err.status === 401) { Auth.setHint(null); location.replace("login.html?next=dashboard.html"); return; }
      panel.innerHTML = `<div class="empty"><h2>Couldn't load your orders</h2><p>${esc(err.message)}</p><button class="btn btn-primary" onclick="location.reload()">Try again</button></div>`; header(); return;
    }
    show(location.hash.slice(1) || "overview", false);
  })();
})();
