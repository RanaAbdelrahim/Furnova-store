/* cart.js — cart logic (shared) + the Cart page UI.
   The cart (product id, quantity, colour) is kept in localStorage ("fs_cart") so it survives page reloads.
   Prices, names and stock are NOT stored: the cart page asks the API for them, and at checkout the
   server recalculates everything from MongoDB. */
const Cart = {
  key: "fs_cart",
  MAX: 10,
  /* keeps only valid lines (ignores old Phase 1 carts that used numeric ids) */
  items() { return Store.get(this.key, []).filter(i => i && typeof i.id === "string" && i.id.length === 24 && i.qty > 0); },
  save(items) { Store.set(this.key, items); if (typeof updateCartBadge === "function") updateCartBadge(); },
  add(id, qty = 1, color = null) {
    const p = getProduct(id);                       // product data loaded from the API
    if (!p || p.stock === 0) return false;
    const cap = Math.min(this.MAX, p.stock);
    const items = this.items();
    const line = items.find(i => i.id === p.id && i.color === color);
    if (line) line.qty = Math.min(line.qty + qty, cap); else items.push({ id: p.id, qty: Math.min(qty, cap), color });
    this.save(items);
    return true;
  },
  setQty(id, color, qty) {
    const items = this.items();
    const line = items.find(i => i.id === id && i.color === color);
    if (!line) return;
    const p = getProduct(id);
    line.qty = Math.max(1, Math.min(this.MAX, p ? p.stock : this.MAX, qty));
    this.save(items);
  },
  remove(id, color) { this.save(this.items().filter(i => !(i.id === id && i.color === color))); },
  clear() { this.save([]); },
  count() { return this.items().reduce((n, i) => n + i.qty, 0); },
  subtotal() { return this.items().reduce((s, i) => s + (getProduct(i.id)?.price || 0) * i.qty, 0); },
  shipping(sub = this.subtotal()) { return sub === 0 ? 0 : (sub >= SHIPPING.freeOver ? 0 : SHIPPING.flat); },
  total() { const s = this.subtotal(); return s + this.shipping(s); }
};

/* ---------------- Cart page ---------------- */
function initCartPage() {
  const list = document.getElementById("cartList");
  const summary = document.getElementById("cartSummary");
  const dialog = document.getElementById("checkoutDialog");
  const form = document.getElementById("checkoutForm");

  function render() {
    const items = Cart.items();
    if (!items.length) {
      list.innerHTML = `<div class="empty"><h2>Your cart is empty</h2><p>Browse the collection and add something you love.</p><a class="btn btn-primary" href="shop.html">Continue shopping</a></div>`;
      summary.hidden = true; return;
    }
    summary.hidden = false;
    list.innerHTML = items.map(i => {
      const p = getProduct(i.id); const c = i.color ? `<span class="muted">Colour: ${esc(i.color)}</span>` : "";
      return `<article class="cart-item" data-id="${p.id}" data-color="${esc(i.color || "")}">
        <a href="product-details.html?id=${p.id}"><img src="${esc(mainImage(p))}" alt="${esc(p.name)}"></a>
        <div class="cart-info"><h3><a href="product-details.html?id=${p.id}">${esc(p.name)}</a></h3><p class="muted">${esc(p.category)}</p>${c}
          <button class="link-btn" data-act="remove">Remove</button></div>
        <div class="qty" role="group" aria-label="Quantity for ${esc(p.name)}">
          <button data-act="dec" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button data-act="inc" aria-label="Increase quantity">+</button></div>
        <div class="cart-price"><strong>${money(p.price * i.qty)}</strong><small class="muted">${money(p.price)} each</small></div>
      </article>`;
    }).join("");
    const sub = Cart.subtotal(), ship = Cart.shipping(sub);
    document.getElementById("sumSub").textContent = money(sub);
    document.getElementById("sumShip").textContent = ship === 0 ? "Free" : money(ship);
    document.getElementById("sumTotal").textContent = money(sub + ship);
    document.getElementById("shipNote").textContent = ship === 0 ? "You qualify for free shipping." : `Add ${money(SHIPPING.freeOver - sub)} more for free shipping.`;
  }

  /* Loads the CURRENT product data (price, stock) for everything in the cart, then draws it.
     Products that were deleted or sold out are removed from the cart; quantities are capped to the stock. */
  async function load() {
    const items = Cart.items();
    if (!items.length) { render(); return; }
    list.innerHTML = `<p class="muted" style="padding:24px 0">Loading your cart…</p>`; summary.hidden = true;
    try {
      const ids = [...new Set(items.map(i => i.id))];
      await Api.products.list({ ids: ids.join(",") });
      let changed = false;
      const fixed = items.filter(i => { const p = getProduct(i.id); const ok = p && p.stock > 0; if (!ok) changed = true; return ok; })
        .map(i => { const cap = Math.min(Cart.MAX, getProduct(i.id).stock); if (i.qty > cap) { changed = true; return { ...i, qty: cap }; } return i; });
      if (changed) { Cart.save(fixed); toast("Your cart was updated: some items are no longer available in that quantity.", "error"); }
      render();
    } catch (err) {
      list.innerHTML = `<div class="empty"><h2>Couldn't load your cart</h2><p>${esc(err.message)}</p><button class="btn btn-primary" id="retryCart">Try again</button></div>`;
      document.getElementById("retryCart").addEventListener("click", load);
    }
  }

  list.addEventListener("click", e => {
    const btn = e.target.closest("[data-act]"); if (!btn) return;
    const row = btn.closest(".cart-item"); const id = row.dataset.id; const color = row.dataset.color || null;
    const line = Cart.items().find(i => i.id === id && i.color === color);
    if (btn.dataset.act === "remove") { Cart.remove(id, color); toast("Item removed from cart"); }
    if (btn.dataset.act === "inc") { const cap = Math.min(Cart.MAX, getProduct(id).stock); if (line.qty >= cap) toast(`Maximum ${cap} for this item`, "error"); Cart.setQty(id, color, line.qty + 1); }
    if (btn.dataset.act === "dec") Cart.setQty(id, color, line.qty - 1);
    render();
  });

  /* Checkout needs a logged-in user, because orders belong to an account. */
  document.getElementById("checkoutBtn").addEventListener("click", async () => {
    const user = await Auth.sync();
    if (!user) { toast("Please log in to place your order.", "error"); setTimeout(() => location.href = "login.html?next=cart.html", 900); return; }
    form.hidden = false;
    document.getElementById("orderDone").hidden = true;
    document.getElementById("dlgTotal").textContent = money(Cart.total());
    form.fullName.value ||= user.fullName || ""; form.phone.value ||= user.phone || "";
    dialog.showModal();
  });
  dialog.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => dialog.close()));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const rules = { fullName: v => v.trim().length >= 3 || "Enter your full name.", phone: v => /^\+?[\d\s-]{8,15}$/.test(v.trim()) || "Enter a valid phone number.",
      address: v => v.trim().length >= 8 || "Enter your street address.", city: v => v.trim().length >= 2 || "Enter your city." };
    if (!validateForm(form, rules)) { toast("Please fix the highlighted fields", "error"); return; }

    // Only ids, quantities and colours are sent. The server looks up the prices and works out the total itself.
    const payload = {
      items: Cart.items().map(i => ({ product: i.id, quantity: i.qty, color: i.color || "" })),
      shippingAddress: { fullName: form.fullName.value.trim(), phone: form.phone.value.trim(), address: form.address.value.trim(), city: form.city.value.trim() },
      paymentMethod: form.payment.value
    };
    const submit = form.querySelector("[type=submit]"); submit.disabled = true; submit.textContent = "Placing order…";
    try {
      const order = await Api.orders.create(payload);
      Cart.clear(); render();
      form.hidden = true; document.getElementById("orderDone").hidden = false;
      document.getElementById("orderNo").textContent = order.orderNumber;
      document.getElementById("orderTotalDone").textContent = money(order.totalPrice);
      toast("Order placed successfully", "success");
    } catch (err) {
      if (err.status === 401) { toast("Your session expired. Please log in again.", "error"); setTimeout(() => location.href = "login.html?next=cart.html", 900); }
      else if (!showFieldErrors(form, err.errors, {})) {
        toast(err.message, "error");
        if (err.status === 400) { dialog.close(); load(); } // most likely a stock problem: refresh the cart with current stock
      } else toast("Please fix the highlighted fields", "error");
    } finally { submit.disabled = false; submit.textContent = "Place order"; }
  });
  load();
}
if (document.body.dataset.page === "cart") document.addEventListener("DOMContentLoaded", initCartPage);
