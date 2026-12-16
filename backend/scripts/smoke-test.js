require('dotenv').config();
const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`;

class Client {
  constructor() { this.cookie = ''; }
  async call(method, path, body) {
    const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    let json = null; try { json = await res.json(); } catch { /* no body */ }
    return { status: res.status, json, setCookie: set };
  }
}
let passed = 0, failed = 0;
const check = (name, ok, info) => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '   -> ' + JSON.stringify(info)}`); };

(async () => {
  const anon = new Client(), user = new Client(), admin = new Client();
  const email = `smoke.${Date.now()}@example.com`;
  let r;

  try { r = await anon.call('GET', '/api/health'); } catch { console.error(`Cannot reach ${BASE}. Start the server first: npm run dev`); process.exit(1); }

  // ---- products (public) ----
  r = await anon.call('GET', '/api/products'); check('GET /api/products returns >= 10 products', r.status === 200 && r.json.length >= 10, r.status);
  const all = r.json;
  r = await anon.call('GET', '/api/products?category=sofas'); check('filter ?category=sofas', r.status === 200 && r.json.length > 0 && r.json.every((p) => p.category === 'Sofas'), r.status);
  r = await anon.call('GET', '/api/products?featured=true'); check('filter ?featured=true', r.status === 200 && r.json.length > 0 && r.json.every((p) => p.isFeatured), r.status);
  r = await anon.call('GET', '/api/products?q=oak&sort=price-asc'); check('search + sort', r.status === 200 && r.json.every((p, i, a) => i === 0 || a[i - 1].price <= p.price), r.status);
  r = await anon.call('GET', `/api/products/${all[0].id}`); check('GET one product', r.status === 200 && r.json.id === all[0].id, r.status);
  r = await anon.call('GET', '/api/products/123'); check('invalid id -> 400', r.status === 400, r);
  r = await anon.call('GET', '/api/products/' + '0'.repeat(24)); check('missing product -> 404', r.status === 404, r);

  // ---- auth ----
  r = await user.call('POST', '/api/auth/register', { fullName: 'Smoke Tester', email, phone: '+20 100 111 2222', password: 'Password123', role: 'admin' });
  check('register -> 201, role forced to "user"', r.status === 201 && r.json.user.role === 'user', r);
  check('register: HttpOnly cookie, no password in response', /HttpOnly/i.test(r.setCookie || '') && !JSON.stringify(r.json).includes('password'), r.json);
  r = await anon.call('POST', '/api/auth/register', { fullName: 'Smoke Tester', email, phone: '+20 100 111 2222', password: 'Password123' }); check('duplicate email -> 400', r.status === 400, r);
  r = await anon.call('POST', '/api/auth/register', { fullName: 'x', email: 'nope', phone: '1', password: '1' }); check('invalid registration -> 400 with field errors', r.status === 400 && r.json.errors, r);
  r = await anon.call('POST', '/api/auth/login', { email, password: 'wrong-password' }); check('wrong password -> 401', r.status === 401, r);
  r = await user.call('GET', '/api/auth/me'); check('GET /api/auth/me', r.status === 200 && r.json.user.email === email, r);
  r = await anon.call('GET', '/api/auth/me'); check('me without cookie -> 401', r.status === 401, r);

  // ---- admin protection ----
  r = await user.call('POST', '/api/products', { name: 'Hack' }); check('user cannot POST /api/products -> 403', r.status === 403, r);
  r = await user.call('GET', '/api/orders/admin/all'); check('user cannot read all orders -> 403', r.status === 403, r);
  r = await user.call('GET', '/api/auth/users'); check('user cannot list users -> 403', r.status === 403, r);
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) { console.log('SKIP  admin checks (ADMIN_EMAIL / ADMIN_PASSWORD missing in .env)'); }
  else {
    r = await admin.call('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }); check('admin login', r.status === 200 && r.json.user.role === 'admin', r);
    r = await admin.call('POST', '/api/products', { name: 'Smoke Test Chair', category: 'Chairs', price: 100, stock: 3, image: 'assets/images/products/oslo-sofa.jpg', description: 'Temporary product used by the smoke test.' });
    check('admin POST product -> 201', r.status === 201, r); const pid = r.json && r.json.id;
    r = await admin.call('POST', '/api/products', { name: 'Bad', price: -1 }); check('admin POST invalid product -> 400', r.status === 400, r);

    // ---- orders ----
    const addr = { fullName: 'Smoke Tester', phone: '+20 100 111 2222', address: '1 Test Street', city: 'Cairo' };
    r = await user.call('POST', '/api/orders', { items: [{ product: pid, quantity: 2 }], shippingAddress: addr, totalPrice: 1 });
    check('order -> 201, total computed by the server (2 x 100 + 49 shipping)', r.status === 201 && r.json.subtotal === 200 && r.json.shippingCost === 49 && r.json.totalPrice === 249, r); const oid = r.json && r.json.id;
    r = await anon.call('GET', `/api/products/${pid}`); check('stock reduced 3 -> 1', r.json.stock === 1, r.json);
    r = await user.call('POST', '/api/orders', { items: [{ product: pid, quantity: 5 }], shippingAddress: addr }); check('insufficient stock -> 400', r.status === 400, r);
    r = await user.call('GET', '/api/orders'); check('GET /api/orders lists own order', r.status === 200 && r.json.some((o) => o.id === oid), r);
    r = await user.call('PUT', `/api/orders/${oid}/status`, { orderStatus: 'Delivered' }); check('user cannot change status -> 403', r.status === 403, r);
    r = await admin.call('PUT', `/api/orders/${oid}/status`, { orderStatus: 'Shipped' }); check('admin changes status', r.status === 200 && r.json.orderStatus === 'Shipped', r);
    r = await admin.call('GET', '/api/orders/admin/all'); check('admin lists all orders', r.status === 200 && r.json.some((o) => o.id === oid), r);
    r = await admin.call('PUT', `/api/products/${pid}`, { price: 120 }); check('admin PUT product', r.status === 200 && r.json.price === 120, r);
    r = await admin.call('DELETE', `/api/products/${pid}`); check('admin DELETE product', r.status === 200, r);
    r = await anon.call('GET', `/api/products/${pid}`); check('deleted product -> 404', r.status === 404, r);
  }

  r = await user.call('POST', '/api/auth/logout'); check('logout', r.status === 200, r);
  r = await user.call('GET', '/api/auth/me'); check('after logout /me -> 401', r.status === 401, r);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
