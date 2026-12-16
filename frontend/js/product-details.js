/* product-details.js — shows the product chosen on the Shop page (?id=<MongoDB id>), loaded from the API. */
(function () {
  const root = document.getElementById("detail");
  const id = new URLSearchParams(location.search).get("id");
  const notFound = (title, text) => { root.innerHTML = `<div class="empty" style="margin:48px 0"><h2>${title}</h2><p>${esc(text)}</p><a class="btn btn-primary" href="shop.html">Back to shop</a></div>`; };

  async function init() {
    root.innerHTML = `<p class="muted" style="padding:60px 0;text-align:center">Loading product…</p>`;
    if (!id) return notFound("Product not found", "No product was selected.");
    let p;
    try { p = await Api.products.get(id); }
    catch (err) {
      if (err.status === 400 || err.status === 404) return notFound("Product not found", "This item may have been removed.");
      root.innerHTML = `<div class="empty" style="margin:48px 0"><h2>Couldn't load this product</h2><p>${esc(err.message)}</p><button class="btn btn-primary" id="retry">Try again</button></div>`;
      document.getElementById("retry").addEventListener("click", init); return;
    }
    render(p);
    loadRelated(p);
  }

  function render(p) {
    document.title = `${p.name} — Furnova`;
    const images = galleryImages(p), colors = p.colors || [];
    const sale = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const stock = p.stock === 0 ? ["none", "Out of stock"] : p.stock <= 10 ? ["low", `Only ${p.stock} left`] : ["in", "In stock"];
    const d = p.dimensions || {}, hasDims = d.width || d.depth || d.height;
    let color = colors[0] || null, qty = 1, current = 0;

    root.innerHTML = `
    <div class="crumbs" style="padding-top:28px"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / <a href="shop.html?cat=${encodeURIComponent(p.category)}">${esc(p.category)}</a> / ${esc(p.name)}</div>
    <div class="pd">
      <div><div class="pd-main"><img id="mainImg" src="${esc(images[0])}" alt="${esc(p.name)}"></div>
        ${images.length > 1 ? `<div class="thumbs" id="thumbs">${images.map((s, i) => `<button data-i="${i}" aria-current="${i === 0}" aria-label="View image ${i + 1}"><img src="${esc(s)}" alt=""></button>`).join("")}</div>` : ""}</div>
      <div class="pd-info">
        <span class="muted">${esc(p.category)}</span><h1>${esc(p.name)}</h1>
        <div class="rating">${renderStars(p.rating)} <span>${p.rating} · ${p.reviews} reviews</span></div>
        <p class="price" style="margin:14px 0 6px">${money(p.price)}${p.oldPrice ? ` <s>${money(p.oldPrice)}</s><span class="save">Save ${sale}%</span>` : ""}</p>
        <span class="stock ${stock[0]}">${stock[1]}</span>
        <p style="margin-top:18px">${esc(p.description)}</p>
        ${colors.length ? `<div class="opt-label">Colour / finish: <span id="colorName" class="muted">${esc(color)}</span></div>
        <div class="swatches" id="swatches">${colors.map((c, i) => `<button data-c="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join("")}</div>` : ""}
        <div class="buy">
          <div class="qty" role="group" aria-label="Quantity"><button id="dec" aria-label="Decrease">−</button><span id="qty">1</span><button id="inc" aria-label="Increase">+</button></div>
          <button class="btn btn-primary" id="addBtn" ${p.stock === 0 ? "disabled" : ""}>${p.stock === 0 ? "Out of stock" : "Add to cart"}</button>
          <button class="btn btn-outline" data-wish="${p.id}" aria-pressed="${Wishlist.has(p.id)}">♡ Wishlist</button>
        </div>
        <table class="specs"><caption class="opt-label" style="text-align:left">Details</caption>
          <tr><th>Material</th><td>${esc(p.material || "—")}</td></tr>
          <tr><th>Dimensions (W × D × H)</th><td>${hasDims ? `${d.width} × ${d.depth} × ${d.height} cm` : "—"}</td></tr>
          <tr><th>Availability</th><td>${stock[1]}</td></tr>
          <tr><th>Delivery</th><td>Free over ${money(SHIPPING.freeOver)}, otherwise ${money(SHIPPING.flat)}</td></tr></table>
      </div></div>`;

    const $ = x => document.getElementById(x);
    const thumbs = $("thumbs");
    if (thumbs) thumbs.addEventListener("click", e => {
      const b = e.target.closest("[data-i]"); if (!b) return; current = +b.dataset.i;
      $("mainImg").src = images[current];
      thumbs.querySelectorAll("button").forEach((t, i) => t.setAttribute("aria-current", i === current));
    });
    const sw = $("swatches");
    if (sw) sw.addEventListener("click", e => {
      const b = e.target.closest("[data-c]"); if (!b) return; color = b.dataset.c; $("colorName").textContent = color;
      sw.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    });
    const max = Math.min(10, p.stock || 1);
    $("inc").addEventListener("click", () => { if (qty < max) $("qty").textContent = ++qty; else toast(`Only ${max} available per order`, "error"); });
    $("dec").addEventListener("click", () => { if (qty > 1) $("qty").textContent = --qty; });
    $("addBtn").addEventListener("click", () => { if (Cart.add(p.id, qty, color)) toast(`${qty} × ${p.name} added to cart`, "success"); else toast("This item is out of stock", "error"); });
  }

  async function loadRelated(p) {
    try {
      const rel = await Api.products.related(p.id);
      document.getElementById("related").innerHTML = rel.map(productCard).join("");
      document.getElementById("relatedWrap").hidden = rel.length === 0;
    } catch { /* related products are optional: hide the section if they cannot be loaded */ }
  }

  init();
})();
