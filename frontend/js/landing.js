/* landing.js — landing page behaviour: fit-to-screen scaling, theme toggle, FAQ accordion, reviews carousel. */
(function () {
  const page = document.getElementById("page"), wrap = document.getElementById("pageWrap");

  /* The design is a fixed 1280 × 4888 canvas. On narrower screens it is scaled down, never re-laid-out,
     so it always matches the reference exactly. */
  function fit() {
    const s = document.documentElement.clientWidth / 1280;
    page.style.transform = `scale(${s})`;
    wrap.style.width = "100%";
    wrap.style.height = page.offsetHeight * s + "px"; // page height is set in landing.css
  }
  fit(); window.addEventListener("resize", fit);
  document.querySelector(".scroll-chev").addEventListener("click", e => {
    e.preventDefault();
    const s = Math.min(1, document.documentElement.clientWidth / 1280);
    window.scrollTo({ top: 885 * s - 40, behavior: "smooth" });
  });

  /* theme */
  document.getElementById("themeFab").addEventListener("click", toggleTheme);

  /* FAQ — one open at a time */
  document.querySelectorAll(".faq-q").forEach(btn => btn.addEventListener("click", () => {
    const item = btn.parentElement, wasOpen = item.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach(i => { i.classList.remove("open"); i.querySelector(".faq-q").setAttribute("aria-expanded", "false"); });
    if (!wasOpen) { item.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
  }));

  /* reviews carousel: 4 pages × 2 cards */
  const reviews = [
    ["Stephen", "The service was impeccable, the amenities were top-notch, and the sofa was incredibly comfortable."],
    ["Robert", "The attention to detail in every piece and the friendly team made my purchase memorable."],
    ["Amira", "Delivery was on time and the oak dining table looks even better than the photos."],
    ["Daniel", "Great quality for the price. Assembly was simple and the finish feels premium."],
    ["Layla", "We furnished our whole bedroom here. The bed and wardrobe are solid and beautiful."],
    ["Omar", "Excellent support. They helped me pick the right size armchair for a small corner."],
    ["Nour", "The velvet loveseat is gorgeous. Fabric quality is far better than I expected."],
    ["James", "Easy checkout, quick delivery and everything arrived perfectly packaged."]
  ];
  const cards = document.querySelectorAll(".t-card"), dots = document.querySelectorAll("#dots span");
  let page_i = 2; // matches the reference, where the third dot is active
  function showReviews() {
    cards.forEach((c, k) => {
      const [name, text] = reviews[(page_i * 2 + k) % reviews.length];
      c.querySelector(".t-name").textContent = name; c.querySelector(".t-text").textContent = text;
      c.querySelector(".t-avatar").src = `assets/images/avatar-${((page_i * 2 + k) % 8) + 1}.jpg`;
    });
    dots.forEach((d, i) => d.classList.toggle("on", i === page_i));
  }
  document.querySelector(".t-prev").addEventListener("click", () => { page_i = (page_i + 3) % 4; showReviews(); });
  document.querySelector(".t-next").addEventListener("click", () => { page_i = (page_i + 1) % 4; showReviews(); });
  dots.forEach((d, i) => d.addEventListener("click", () => { page_i = i; showReviews(); }));
  showReviews();

  /* featured products — loaded from MongoDB through the API (GET /api/products?featured=true&limit=4) */
  const grid = document.getElementById("featuredGrid");
  async function loadFeatured() {
    try {
      const list = await Api.products.list({ featured: true, limit: 4, sort: "popularity" });
      if (!list.length) { grid.innerHTML = `<div class="fp-msg">No featured products yet — check back soon.</div>`; return; }
      grid.innerHTML = list.map(p => {
        const sale = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
        return `<a class="fp-card" href="product-details.html?id=${p.id}" aria-label="${esc(p.name)}, ${money(p.price)}">
          <span class="fp-img"><img src="${esc(mainImage(p))}" alt="${esc(p.name)}" loading="lazy" width="254" height="254">${sale ? `<span class="fp-tag">-${sale}%</span>` : ""}</span>
          <span class="fp-cat">${esc(p.category)}</span><span class="fp-name">${esc(p.name)}</span>
          <span class="fp-price">${money(p.price)}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ""}</span></a>`;
      }).join("");
    } catch (err) {
      grid.innerHTML = `<div class="fp-msg">${esc(err.message)}<br><button id="fpRetry">Try again</button></div>`;
      document.getElementById("fpRetry").addEventListener("click", () => { grid.innerHTML = '<div class="fp-skel"></div><div class="fp-skel"></div><div class="fp-skel"></div><div class="fp-skel"></div>'; loadFeatured(); });
    }
  }
  loadFeatured();
})();
