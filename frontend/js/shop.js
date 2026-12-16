/* shop.js — Shop page. Filtering, searching and sorting are done by the API (query parameters),
   so only the products you actually asked for are downloaded. */
(function () {
  const state = { q: "", cat: "All", sort: "popularity" };
  let categories = [];            // [{ name, count }] from GET /api/products/categories
  let requestId = 0;              // ignore answers of old requests when the user types fast
  const $ = id => document.getElementById(id);

  function renderChips() {
    const total = categories.reduce((n, c) => n + c.count, 0);
    $("chips").innerHTML = [{ name: "All", count: total }, ...categories].map(c =>
      `<button class="chip" data-cat="${esc(c.name)}" aria-pressed="${state.cat === c.name}">${esc(c.name)} (${c.count})</button>`).join("");
  }

  function showError(err) {
    $("grid").hidden = true; $("empty").hidden = false;
    $("empty").innerHTML = `<h2>Something went wrong</h2><p>${esc(err.message)}</p><button class="btn btn-outline" id="retry">Try again</button>`;
    $("retry").addEventListener("click", load);
    $("count").textContent = "";
  }

  async function load() {
    const myRequest = ++requestId;
    $("count").textContent = "Loading products…";
    try {
      // GET /api/products?category=Sofas&q=oak&sort=price-asc
      const list = await Api.products.list({ category: state.cat === "All" ? "" : state.cat, q: state.q.trim(), sort: state.sort });
      if (myRequest !== requestId) return;
      $("grid").innerHTML = list.map(productCard).join("");
      $("count").textContent = `${list.length} product${list.length === 1 ? "" : "s"}${state.cat !== "All" ? " in " + state.cat : ""}`;
      $("empty").innerHTML = `<h2>No products found</h2><p>Try a different search term or category.</p><button class="btn btn-outline" id="reset">Clear filters</button>`;
      $("reset").addEventListener("click", reset);
      $("empty").hidden = list.length > 0; $("grid").hidden = list.length === 0;
    } catch (err) { if (myRequest === requestId) showError(err); }
    renderChips();
  }

  function reset() { state.q = ""; state.cat = "All"; $("q").value = ""; load(); }

  let timer;
  $("q").addEventListener("input", e => { state.q = e.target.value; clearTimeout(timer); timer = setTimeout(load, 250); }); // wait until typing pauses
  $("sort").addEventListener("change", e => { state.sort = e.target.value; load(); });
  $("chips").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { state.cat = b.dataset.cat; load(); } });

  (async function init() {
    try { categories = await Api.products.categories(); } catch { categories = []; } // the product request below reports connection problems
    const wanted = new URLSearchParams(location.search).get("cat");               // e.g. shop.html?cat=Sofas (landing page links)
    const match = categories.find(c => c.name.toLowerCase() === (wanted || "").toLowerCase());
    if (match) state.cat = match.name;
    renderChips(); load();
  })();
})();
