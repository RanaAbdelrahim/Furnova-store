/* ==========================================================
   products.js — small helpers shared by the pages that show products.
   Phase 1 kept a hard-coded PRODUCTS array here. In Phase 2 the products live in MongoDB and
   are loaded with Api.products.* (see api.js), so only helpers remain.
   ========================================================== */

/* Look up a product the page has already loaded from the API (see ProductCache in api.js). */
const getProduct = (id) => ProductCache.get(String(id));

/* Main picture of a product, with a fallback if it has none. */
const mainImage = (p) => (p.images && p.images[0]) || p.image || "assets/images/hero.jpg";
const galleryImages = (p) => (p.images && p.images.length ? p.images : [mainImage(p)]);

const renderStars = (rating) => {
  const full = Math.round(rating);
  return `<span class="stars" aria-label="${rating} out of 5">${"★".repeat(full)}<span class="off">${"★".repeat(5 - full)}</span></span>`;
};

/* Display-only copy of the shipping rule (the server calculates the real one — backend/config/constants.js). */
const SHIPPING = { freeOver: 500, flat: 49 };
