const IMG_DIR = 'assets/images/products';
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const gallery = (slug) => [`${IMG_DIR}/${slug}.jpg`, `${IMG_DIR}/${slug}-2.jpg`, `${IMG_DIR}/${slug}-3.jpg`];

const phase1 = [
  { slug: "oslo-sofa", name: "Oslo 3-Seater Sofa", category: "Sofas", price: 1249, oldPrice: 1499, rating: 4.8, reviews: 126, popularity: 98, stock: 14, isFeatured: true,
    colors: ["Stone Grey","Sand","Forest Green"], material: "Linen blend, solid beech frame", dimensions: { width: 215, depth: 92, height: 84 },
    description: "A relaxed, generously proportioned sofa with deep seats and a solid beech frame. The removable linen-blend covers are easy to wash and the high-resilience foam keeps its shape for years." },
  { slug: "milan-loveseat", name: "Milan Velvet Loveseat", category: "Sofas", price: 899, oldPrice: null, rating: 4.6, reviews: 74, popularity: 76, stock: 9, isFeatured: false,
    colors: ["Emerald","Dusty Rose","Charcoal"], material: "Cotton velvet, kiln-dried hardwood", dimensions: { width: 158, depth: 85, height: 80 },
    description: "Compact and quietly luxurious. The Milan loveseat has a softly curved back, button-free cushions and tapered brass-finish legs that suit smaller living rooms." },
  { slug: "aria-sectional", name: "Aria Corner Sectional", category: "Sofas", price: 1899, oldPrice: 2250, rating: 4.9, reviews: 58, popularity: 91, stock: 5, isFeatured: false,
    colors: ["Oatmeal","Slate"], material: "Performance fabric, engineered hardwood", dimensions: { width: 290, depth: 170, height: 82 },
    description: "A modular corner sectional built for family evenings. Stain-resistant performance fabric, a reversible chaise and extra-deep seating make it the centrepiece of any lounge." },
  { slug: "nordic-lounge-chair", name: "Nordic Lounge Chair", category: "Chairs", price: 349, oldPrice: null, rating: 4.7, reviews: 211, popularity: 95, stock: 22, isFeatured: true,
    colors: ["Natural Oak","Walnut"], material: "Solid oak, woven cord seat", dimensions: { width: 68, depth: 74, height: 78 },
    description: "A Scandinavian-inspired lounge chair with a sculpted oak frame and hand-woven cord seat. Light enough to move, comfortable enough to read in for hours." },
  { slug: "verona-dining-chair", name: "Verona Dining Chair", category: "Chairs", price: 129, oldPrice: null, rating: 4.4, reviews: 342, popularity: 88, stock: 40, isFeatured: false,
    colors: ["Cream","Terracotta","Black"], material: "Bouclé fabric, powder-coated steel", dimensions: { width: 48, depth: 55, height: 82 },
    description: "A supportive dining chair with a gently curved back and soft bouclé upholstery. Stackable legs and a wipe-clean base make it a practical everyday choice." },
  { slug: "haven-armchair", name: "Haven Accent Armchair", category: "Chairs", price: 429, oldPrice: 499, rating: 4.5, reviews: 97, popularity: 70, stock: 11, isFeatured: false,
    colors: ["Mustard","Teal","Ivory"], material: "Velvet, beech legs", dimensions: { width: 74, depth: 78, height: 80 },
    description: "A statement armchair with a rounded barrel back and a deep, cushioned seat. Adds colour and comfort to a bedroom corner or reading nook." },
  { slug: "aspen-dining-table", name: "Aspen Oak Dining Table", category: "Tables", price: 799, oldPrice: null, rating: 4.8, reviews: 143, popularity: 93, stock: 8, isFeatured: true,
    colors: ["Natural Oak","Smoked Oak"], material: "Solid oak, oil finish", dimensions: { width: 200, depth: 95, height: 75 },
    description: "A solid oak dining table that seats six comfortably. The hand-finished oil surface highlights the grain and is easy to refresh over the years." },
  { slug: "luna-coffee-table", name: "Luna Round Coffee Table", category: "Tables", price: 289, oldPrice: 340, rating: 4.6, reviews: 88, popularity: 81, stock: 17, isFeatured: false,
    colors: ["White Marble","Black Marble"], material: "Marble top, brushed metal base", dimensions: { width: 80, depth: 80, height: 40 },
    description: "A sculptural round coffee table with a honed marble top and slim metal base. Pairs beautifully with the Oslo and Milan sofas." },
  { slug: "atlas-console", name: "Atlas Console Table", category: "Tables", price: 359, oldPrice: null, rating: 4.3, reviews: 52, popularity: 55, stock: 13, isFeatured: false,
    colors: ["Walnut","Natural Oak"], material: "Walnut veneer, steel frame", dimensions: { width: 120, depth: 32, height: 80 },
    description: "A slim console that suits hallways and behind-the-sofa spaces. A lower shelf keeps keys, books and baskets within reach." },
  { slug: "serene-queen-bed", name: "Serene Queen Bed", category: "Beds", price: 999, oldPrice: null, rating: 4.7, reviews: 119, popularity: 89, stock: 10, isFeatured: true,
    colors: ["Light Grey","Beige"], material: "Upholstered headboard, solid pine slats", dimensions: { width: 165, depth: 215, height: 110 },
    description: "A calm, upholstered queen bed with a tall padded headboard and sturdy slatted base — no box spring required." },
  { slug: "cloud-king-bed", name: "Cloud Upholstered King Bed", category: "Beds", price: 1399, oldPrice: 1599, rating: 4.9, reviews: 64, popularity: 84, stock: 6, isFeatured: false,
    colors: ["Ivory","Mocha"], material: "Bouclé upholstery, hardwood frame", dimensions: { width: 190, depth: 220, height: 120 },
    description: "Wrapped in soft bouclé with a wide channel-tufted headboard, the Cloud king bed turns a bedroom into a retreat." },
  { slug: "haven-platform-bed", name: "Haven Platform Bed", category: "Beds", price: 749, oldPrice: null, rating: 4.5, reviews: 80, popularity: 66, stock: 15, isFeatured: false,
    colors: ["Natural Oak","Walnut"], material: "Solid oak, hidden joinery", dimensions: { width: 160, depth: 210, height: 90 },
    description: "A low-profile platform bed in solid oak with clean lines and hidden joinery. Quiet, solid and built to last." },
  { slug: "linea-wardrobe", name: "Linea 3-Door Wardrobe", category: "Wardrobes", price: 899, oldPrice: null, rating: 4.4, reviews: 71, popularity: 72, stock: 9, isFeatured: false,
    colors: ["White Oak","Graphite"], material: "Engineered wood, soft-close hinges", dimensions: { width: 150, depth: 58, height: 210 },
    description: "A spacious three-door wardrobe with a hanging rail, adjustable shelves and two internal drawers. Soft-close hinges keep it quiet." },
  { slug: "arden-sliding-wardrobe", name: "Arden Sliding Wardrobe", category: "Wardrobes", price: 1199, oldPrice: 1349, rating: 4.6, reviews: 49, popularity: 63, stock: 4, isFeatured: false,
    colors: ["Mirror Front","Matte White"], material: "Aluminium frame, mirrored glass", dimensions: { width: 200, depth: 62, height: 220 },
    description: "Sliding doors save floor space and the full-length mirror front brightens the room. Includes a modular interior with drawers and shoe racks." },
  { slug: "nova-open-wardrobe", name: "Nova Open Wardrobe", category: "Wardrobes", price: 549, oldPrice: null, rating: 4.2, reviews: 38, popularity: 47, stock: 0, isFeatured: false,
    colors: ["Black Steel","White"], material: "Powder-coated steel, oak shelves", dimensions: { width: 120, depth: 45, height: 190 },
    description: "An open wardrobe system for a boutique-style dressing area. Oak shelves and a steel rail keep favourite pieces on display." },
  { slug: "terra-vase", name: "Terra Ceramic Vase", category: "Decorations", price: 59, oldPrice: null, rating: 4.7, reviews: 164, popularity: 79, stock: 60, isFeatured: false,
    colors: ["Terracotta","Bone White"], material: "Hand-glazed stoneware", dimensions: { width: 18, depth: 18, height: 32 },
    description: "A hand-glazed stoneware vase with a softly irregular silhouette. Each piece is slightly different." },
  { slug: "halo-mirror", name: "Halo Wall Mirror", category: "Decorations", price: 149, oldPrice: 179, rating: 4.8, reviews: 132, popularity: 86, stock: 25, isFeatured: true,
    colors: ["Brass","Matte Black"], material: "Metal frame, bevelled glass", dimensions: { width: 80, depth: 3, height: 80 },
    description: "A round wall mirror with a slim metal frame. Opens up hallways and brightens dark corners." },
  { slug: "loom-wall-art", name: "Loom Woven Wall Art", category: "Decorations", price: 89, oldPrice: null, rating: 4.5, reviews: 57, popularity: 58, stock: 31, isFeatured: false,
    colors: ["Natural","Sage"], material: "Cotton and jute, driftwood bar", dimensions: { width: 60, depth: 2, height: 90 },
    description: "A hand-woven wall hanging in cotton and jute on a driftwood bar. Adds texture and warmth above a bed or sofa." }
];

// ---------------------------------------------------------------------------
const EGP_PER_USD = 15;
const usd = (egp) => Math.round(egp / EGP_PER_USD);

const original = [
  // ---------- sofas ----------
  { name: 'Nordic 3-Seater Sofa', category: 'Sofas', priceEGP: 18500,
    description: 'Soft three-seater sofa with deep cushions, perfect for a family living room.',
    material: 'Linen fabric', color: 'Light grey', stock: 8, featured: true,
    rating: 4.7, reviews: 88, popularity: 80, dimensions: { width: 210, depth: 90, height: 85 } },
  { name: 'Velvet Corner Sofa', category: 'Sofas', priceEGP: 27900,
    description: 'L-shaped corner sofa in rich velvet with a solid wooden base.',
    material: 'Velvet', color: 'Emerald green', stock: 4, featured: true,
    rating: 4.8, reviews: 64, popularity: 87, dimensions: { width: 260, depth: 160, height: 82 } },
  { name: 'Compact Loveseat', category: 'Sofas', priceEGP: 9800,
    description: 'Small two-seater that fits apartments and reading corners.',
    material: 'Cotton blend', color: 'Beige', stock: 12, featured: false,
    rating: 4.4, reviews: 51, popularity: 62, dimensions: { width: 150, depth: 82, height: 78 } },
  { name: 'Modular Fabric Sofa', category: 'Sofas', priceEGP: 21400,
    description: 'Modular sofa made of separate pieces, so you can arrange it your own way.',
    material: 'Polyester fabric', color: 'Charcoal', stock: 6, featured: false,
    rating: 4.6, reviews: 39, popularity: 74, dimensions: { width: 280, depth: 95, height: 80 } },

  // ---------- chairs ----------
  { name: 'Oak Dining Chair', category: 'Chairs', priceEGP: 2200,
    description: 'Sturdy dining chair with a curved back and smooth oak finish.',
    material: 'Solid oak', color: 'Natural oak', stock: 30, featured: true,
    rating: 4.5, reviews: 176, popularity: 83, dimensions: { width: 46, depth: 52, height: 84 } },
  { name: 'Ergonomic Office Chair', category: 'Chairs', priceEGP: 5400,
    description: 'Adjustable office chair with lumbar support and breathable mesh.',
    material: 'Mesh and steel', color: 'Black', stock: 15, featured: false,
    rating: 4.6, reviews: 142, popularity: 85, dimensions: { width: 64, depth: 64, height: 115 } },
  { name: 'Lounge Armchair', category: 'Chairs', priceEGP: 7600,
    description: 'Wide armchair with a high back for relaxing and reading.',
    material: 'Leather', color: 'Brown', stock: 9, featured: false,
    rating: 4.7, reviews: 73, popularity: 78, dimensions: { width: 82, depth: 85, height: 102 } },
  { name: 'Rattan Garden Chair', category: 'Chairs', priceEGP: 3100,
    description: 'Light rattan chair with a soft cushion, good for balconies and gardens.',
    material: 'Rattan', color: 'Natural', stock: 22, featured: false,
    rating: 4.3, reviews: 61, popularity: 57, dimensions: { width: 60, depth: 62, height: 85 } },

  // ---------- tables ----------
  { name: 'Round Coffee Table', category: 'Tables', priceEGP: 3900,
    description: 'Round coffee table with a marble top and thin metal legs.',
    material: 'Marble and metal', color: 'White and gold', stock: 14, featured: true,
    rating: 4.6, reviews: 95, popularity: 80, dimensions: { width: 90, depth: 90, height: 42 } },
  { name: 'Extendable Dining Table', category: 'Tables', priceEGP: 14200,
    description: 'Dining table that grows from 4 to 8 seats when you have guests.',
    material: 'Walnut wood', color: 'Dark walnut', stock: 5, featured: false,
    rating: 4.8, reviews: 47, popularity: 71, dimensions: { width: 180, depth: 90, height: 76 } },
  { name: 'Glass Side Table', category: 'Tables', priceEGP: 2600,
    description: 'Small side table with a glass top, fits next to a sofa or a bed.',
    material: 'Glass and steel', color: 'Clear and black', stock: 25, featured: false,
    rating: 4.2, reviews: 66, popularity: 52, dimensions: { width: 50, depth: 50, height: 55 } },
  { name: 'Study Desk', category: 'Tables', priceEGP: 5800,
    description: 'Simple study desk with a wide surface and one drawer.',
    material: 'Engineered wood', color: 'Oak', stock: 16, featured: true,
    rating: 4.5, reviews: 118, popularity: 82, dimensions: { width: 120, depth: 60, height: 75 } },

  // ---------- beds ----------
  { name: 'Queen Upholstered Bed', category: 'Beds', priceEGP: 16800,
    description: 'Queen size bed with a padded headboard and strong wooden frame.',
    material: 'Fabric and beech wood', color: 'Dusty blue', stock: 6, featured: true,
    rating: 4.7, reviews: 58, popularity: 76, dimensions: { width: 165, depth: 215, height: 115 } },
  { name: 'Minimal Single Bed', category: 'Beds', priceEGP: 6500,
    description: 'Simple single bed with a clean frame, ideal for kids and guest rooms.',
    material: 'Pine wood', color: 'White', stock: 18, featured: false,
    rating: 4.4, reviews: 84, popularity: 59, dimensions: { width: 95, depth: 200, height: 80 } },
  { name: 'King Size Wooden Bed', category: 'Beds', priceEGP: 23500,
    description: 'Big king size bed with a strong solid wood frame and a tall headboard.',
    material: 'Solid wood', color: 'Dark brown', stock: 3, featured: false,
    rating: 4.8, reviews: 33, popularity: 68, dimensions: { width: 190, depth: 210, height: 120 } },
  { name: 'Bunk Bed for Kids', category: 'Beds', priceEGP: 11900,
    description: 'Two-level bunk bed with a safe ladder, saves space in kids rooms.',
    material: 'Pine wood', color: 'Natural pine', stock: 8, featured: false,
    rating: 4.6, reviews: 52, popularity: 64, dimensions: { width: 100, depth: 205, height: 160 } },

  // ---------- storage ----------
  { name: 'Five-Shelf Bookcase', category: 'Storage', priceEGP: 4300,
    description: 'Tall open bookcase with five shelves for books and decoration.',
    material: 'Engineered wood', color: 'Walnut', stock: 20, featured: false,
    rating: 4.5, reviews: 109, popularity: 69, dimensions: { width: 80, depth: 30, height: 180 } },
  { name: 'Three-Door Wardrobe', category: 'Storage', priceEGP: 12500,
    description: 'Spacious wardrobe with a mirror door, hanging rail and drawers.',
    material: 'MDF with veneer', color: 'Light oak', stock: 7, featured: true,   // (a comma was missing after this entry in the original file)
    rating: 4.5, reviews: 62, popularity: 73, dimensions: { width: 135, depth: 55, height: 200 } },
  { name: 'TV Stand with Drawers', category: 'Storage', priceEGP: 6900,
    description: 'Low TV stand with two drawers and an open shelf for your devices.',
    material: 'MDF', color: 'Grey', stock: 11, featured: false,
    rating: 4.4, reviews: 77, popularity: 60, dimensions: { width: 140, depth: 40, height: 50 } },
  { name: 'Shoe Cabinet', category: 'Storage', priceEGP: 3400,
    description: 'Slim shoe cabinet with fold-down doors, holds up to 12 pairs.',
    material: 'Engineered wood', color: 'White', stock: 19, featured: false,
    rating: 4.3, reviews: 90, popularity: 54, dimensions: { width: 80, depth: 24, height: 110 } }
];

const products = [
  ...phase1.map((p) => {
    const images = gallery(p.slug);
    const { slug, ...rest } = p;
    return { ...rest, image: images[0], images };
  }),
  ...original.map((p) => {
    const slug = slugify(p.name);
    const images = gallery(slug);
    const { priceEGP, color, featured, ...rest } = p;
    return { ...rest, price: usd(priceEGP), oldPrice: null, colors: [color], isFeatured: featured, image: images[0], images };
  })
];

module.exports = products;
