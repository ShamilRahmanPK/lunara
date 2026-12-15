/**
 * Dev-only sample data. Idempotent. Everything is tagged so it can be removed:
 *   pnpm seed:dummy            add sample data
 *   pnpm seed:dummy -- --reset remove it again
 * Products: tag "dummy" · Orders: notes start "[dummy]" · Banners/images: publicId "dummy/..."
 */
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });

import fs from 'node:fs';
import path from 'node:path';
import { connectDb } from '../src/lib/db';
import { Counter } from '../src/lib/counters';
import { syncAllIndexes } from '../src/lib/models';
import { Admin } from '../src/modules/admin/model';
import { AuditLog } from '../src/modules/admin/audit.model';
import { Category, Product } from '../src/modules/catalog/model';
import { createProduct } from '../src/modules/catalog/service';
import { Banner } from '../src/modules/cms/banner.model';
import { Settings } from '../src/modules/cms/settings.model';
import { updateSettings } from '../src/modules/cms/service';
import { Order } from '../src/modules/orders/model';
import { changeStatus, createManualOrder } from '../src/modules/orders/service';
import { WhatsappClick } from '../src/modules/whatsapp/clicks.model';

const PUB = path.join(process.cwd(), 'public', 'dummy');
const COLORS: Record<string, [string, string]> = {
  earrings: ['#F6EFE4', '#E4D2B4'], chains: ['#EFF1F0', '#CBD3D0'], bangles: ['#F7E9E4', '#E8C9C0'],
  rings: ['#EEF2EC', '#CFDCCB'], anklets: ['#F0EEF4', '#D5D0E2'], sets: ['#F6EEF0', '#E6CFD6'],
};
const GOLD = 'url(#gold)';

/** Simple line-art silhouettes in gold; no text, so they read as quiet stand-ins for real photos. */
function motif(kind: string, v: number): string {
  const sw = (n: number) => `fill="none" stroke="${GOLD}" stroke-linecap="round" stroke-width="${n}"`;
  const g = (inner: string) => `<g transform="translate(400 470) rotate(${[0, -14, 10][v % 3]}) scale(${[1, 0.86, 1.1][v % 3]}) translate(-400 -470)" filter="url(#soft)">${inner}</g>`;
  switch (kind) {
    case 'earrings':
      return g(`<circle cx="320" cy="470" r="115" ${sw(7)}/><circle cx="480" cy="470" r="115" ${sw(7)}/><circle cx="320" cy="338" r="13" fill="${GOLD}"/><circle cx="480" cy="338" r="13" fill="${GOLD}"/>`);
    case 'chains':
      return g(`<path d="M190 330 Q400 760 610 330" ${sw(7)} stroke-dasharray="2 22"/><path d="M190 330 Q400 760 610 330" ${sw(3)} opacity=".6"/><circle cx="400" cy="560" r="30" ${sw(7)}/><circle cx="400" cy="560" r="9" fill="${GOLD}"/>`);
    case 'bangles':
      return g(`<ellipse cx="400" cy="500" rx="190" ry="72" ${sw(7)}/><ellipse cx="400" cy="440" rx="190" ry="72" ${sw(7)}/><ellipse cx="400" cy="380" rx="190" ry="72" ${sw(7)}/>`);
    case 'rings':
      return g(`<circle cx="400" cy="520" r="120" ${sw(14)}/><path d="M360 392 L400 340 L440 392 L400 424 Z" ${sw(7)}/>`);
    case 'anklets':
      return g(`<path d="M170 430 Q400 640 630 430" ${sw(7)}/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${220 + i * 60}" cy="${430 + Math.sin((i / 6) * Math.PI) * 130 + 28}" r="12" fill="${GOLD}"/>`).join('')}`);
    default:
      return g(`<path d="M200 330 Q400 640 600 330" ${sw(9)}/><circle cx="400" cy="500" r="34" ${sw(7)}/><circle cx="320" cy="470" r="20" ${sw(7)}/><circle cx="480" cy="470" r="20" ${sw(7)}/>`);
  }
}

function svg(w: number, h: number, [a, b]: [string, string], kind: string, v: number) {
  const defs = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9BC84"/><stop offset=".5" stop-color="#B8935A"/><stop offset="1" stop-color="#8A6A2D"/></linearGradient><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#8A6A2D" flood-opacity=".25"/></filter></defs>`;
  if (kind === 'banner') {
    const rings = [1, 2, 3, 4, 5].map((i) => `<circle cx="${w * 0.78}" cy="${h * 0.5}" r="${Math.min(w, h) * (0.12 + i * 0.1)}" fill="none" stroke="#B8935A" stroke-opacity="${0.55 - i * 0.08}" stroke-width="1.5"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<linearGradient id="em" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0C2420"/><stop offset="1" stop-color="#1F5247"/></linearGradient><rect width="100%" height="100%" fill="url(#em)"/>${rings}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">${defs}<rect width="800" height="1000" fill="url(#bg)"/>${motif(kind, v)}</svg>`;
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function writeImg(name: string, w: number, h: number, colors: [string, string], kind: string, v = 0) {
  fs.mkdirSync(PUB, { recursive: true });
  fs.writeFileSync(path.join(PUB, `${name}.svg`), svg(w, h, colors, kind, v));
  return { publicId: `dummy/${name}`, url: `/dummy/${name}.svg`, width: w, height: h };
}

type V = { size?: string; color?: string; stock: number };
type P = { cat: string; title: string; price: number; was?: number; mat: string; anti?: boolean; tags: string[]; v: V[]; feat?: boolean; fresh?: boolean; w: number; hidden?: boolean };
const rs = (n: number) => n * 100;
const PRODUCTS: P[] = [
  { cat: 'earrings', title: 'Gold Plated Hoop Earrings', price: rs(499), was: rs(699), mat: 'Brass, gold plated', anti: true, tags: ['hoops', 'gold', 'daily'], v: [{ size: 'Small', stock: 12 }, { size: 'Large', stock: 8 }], feat: true, fresh: true, w: 12 },
  { cat: 'earrings', title: 'Pearl Drop Earrings', price: rs(349), mat: 'Faux pearl', tags: ['pearl', 'party'], v: [{ stock: 15 }], fresh: true, w: 9 },
  { cat: 'earrings', title: 'Jhumka Oxidised Silver', price: rs(599), was: rs(799), mat: 'Oxidised alloy', tags: ['jhumka', 'traditional', 'oxidised'], v: [{ color: 'Silver', stock: 2 }, { color: 'Black', stock: 6 }], w: 18 },
  { cat: 'chains', title: 'Rope Chain Necklace', price: rs(899), mat: 'Stainless steel', anti: true, tags: ['chain', 'unisex'], v: [{ size: '16 in', stock: 9 }, { size: '18 in', stock: 10 }, { size: '20 in', stock: 4 }], feat: true, w: 22 },
  { cat: 'chains', title: 'Layered Moon Pendant Chain', price: rs(749), was: rs(999), mat: 'Brass, rose gold plated', tags: ['pendant', 'moon', 'layered'], v: [{ color: 'Rose Gold', stock: 7 }, { color: 'Gold', stock: 0 }], fresh: true, w: 16 },
  { cat: 'chains', title: 'Minimal Bar Chain', price: rs(399), mat: 'Alloy', tags: ['minimal', 'bar'], v: [{ stock: 1 }], w: 10 },
  { cat: 'bangles', title: 'Kerala Gold Look Bangle Set (4 pcs)', price: rs(1299), was: rs(1599), mat: 'Brass, micro gold plated', anti: true, tags: ['bangles', 'wedding', 'traditional'], v: [{ size: '2.4', stock: 6 }, { size: '2.6', stock: 9 }, { size: '2.8', stock: 5 }], feat: true, fresh: true, w: 80 },
  { cat: 'bangles', title: 'Glass Bangle Box (12 pcs)', price: rs(299), mat: 'Glass', tags: ['glass', 'festival'], v: [{ size: '2.4', color: 'Red', stock: 14 }, { size: '2.6', color: 'Green', stock: 11 }], w: 120 },
  { cat: 'bangles', title: 'Kada Bracelet', price: rs(649), mat: 'Alloy', tags: ['kada', 'bracelet'], v: [{ stock: 0 }], w: 45 },
  { cat: 'rings', title: 'Adjustable Floral Ring', price: rs(249), mat: 'Brass', tags: ['adjustable', 'floral'], v: [{ stock: 25 }], fresh: true, w: 4 },
  { cat: 'rings', title: 'Solitaire Stone Ring', price: rs(449), was: rs(599), mat: 'Silver plated, AD stone', anti: true, tags: ['solitaire', 'stone'], v: [{ size: '6', stock: 5 }, { size: '7', stock: 8 }, { size: '8', stock: 3 }], w: 5 },
  { cat: 'rings', title: 'Stackable Ring Trio', price: rs(399), mat: 'Stainless steel', anti: true, tags: ['stackable', 'set'], v: [{ size: '6', stock: 4 }, { size: '7', stock: 6 }], w: 8 },
  { cat: 'anklets', title: 'Silver Look Payal Anklet (pair)', price: rs(549), mat: 'Alloy', tags: ['payal', 'pair', 'bells'], v: [{ stock: 18 }], feat: true, w: 30 },
  { cat: 'anklets', title: 'Beaded Boho Anklet', price: rs(199), mat: 'Beads, thread', tags: ['boho', 'beach'], v: [{ color: 'Multi', stock: 20 }, { color: 'Blue', stock: 3 }], fresh: true, w: 6 },
  { cat: 'anklets', title: 'Gold Plated Chain Anklet', price: rs(399), was: rs(499), mat: 'Brass, gold plated', anti: true, tags: ['chain', 'gold'], v: [{ stock: 10 }], w: 11 },
  { cat: 'sets', title: 'Bridal Kemp Necklace Set', price: rs(2499), was: rs(2999), mat: 'Brass, kemp stones', tags: ['bridal', 'kemp', 'temple'], v: [{ stock: 6 }], feat: true, w: 150 },
  { cat: 'sets', title: 'Pearl Choker Set', price: rs(1499), mat: 'Faux pearl', tags: ['choker', 'pearl', 'party'], v: [{ stock: 9 }], fresh: true, w: 70 },
  { cat: 'sets', title: 'Oxidised Mirror Work Set', price: rs(999), mat: 'Oxidised alloy', tags: ['oxidised', 'mirror'], v: [{ stock: 2 }], hidden: true, w: 90 },
];

const CUSTOMERS = [
  ['Anjali Menon', '9847012345', 'Menon Villa, MG Road', 'Ernakulam', 'Kochi', '682016'],
  ['Fathima Nazar', '9946123456', 'Nazar Manzil, Beach Road', 'Kozhikode', 'Kozhikode', '673001'],
  ['Divya Nair', '9496234567', 'TC 25/1234, Kowdiar', 'Thiruvananthapuram', 'Thiruvananthapuram', '695003'],
  ['Sneha Joseph', '9744345678', 'Joseph House, Pala Road', 'Kottayam', 'Pala', '686575'],
  ['Remya Krishnan', '9388456789', 'Krishna Nivas, Round East', 'Thrissur', 'Thrissur', '680001'],
  ['Shanu Rahim', '9645567890', 'Rahim Cottage, Kannur Road', 'Kannur', 'Thalassery', '670101'],
  ['Priya Suresh', '9567678901', 'Suresh Bhavan, Temple Rd', 'Palakkad', 'Palakkad', '678001'],
  ['Meera Varghese', '9072789012', 'Varghese Tower, MC Road', 'Pathanamthitta', 'Adoor', '691523'],
] as const;

async function reset() {
  const prods = await Product.find({ tags: 'dummy' }, { _id: 1 }).lean();
  const pids = prods.map((p) => p._id);
  const orders = await Order.find({ notes: /^\[dummy\]/ }, { _id: 1 }).lean();
  const oids = orders.map((o) => o._id);
  await WhatsappClick.deleteMany({ productId: { $in: pids } });
  await AuditLog.deleteMany({ $or: [{ entity: 'product', entityId: { $in: pids } }, { entity: 'order', entityId: { $in: oids } }] });
  await Order.deleteMany({ _id: { $in: oids } });
  await Product.deleteMany({ _id: { $in: pids } });
  await Banner.deleteMany({ 'image.publicId': /^dummy\// });
  const s = await Settings.findOne();
  if (s?.upiId === 'lunara@upi') {
    await Settings.updateOne({}, { shippingFee: 0, $unset: { freeShippingAbove: 1, upiId: 1, contact: 1 } });
  }
  fs.rmSync(PUB, { recursive: true, force: true });
  // only rewind counters when nothing real is left
  if ((await Order.countDocuments()) === 0) await Counter.updateOne({ name: 'order' }, { seq: 10000 });
  for (const c of await Category.find()) {
    if ((await Product.countDocuments({ categoryId: c._id })) === 0) await Counter.updateOne({ name: `product:${c.codePrefix}` }, { seq: 100 });
  }
  console.log(`Removed ${pids.length} products, ${oids.length} orders and related dummy data.`);
}

async function main() {
  await connectDb();
  await syncAllIndexes();
  if (process.argv.includes('--reset')) return reset();
  if (await Product.exists({ tags: 'dummy' })) return console.log('Dummy data already present. Run with --reset to remove it first.');

  const owner = await Admin.findOne({ role: 'owner' });
  if (!owner) throw new Error('No owner admin. Run `pnpm seed` first.');
  const actor = { adminId: owner._id, role: 'owner' as const };
  const cats = new Map((await Category.find().lean()).map((c) => [c.slug, c]));

  // ---- products (every category, every stock state, flags, hidden item)
  const made: { sku: string; id: string; p: P; code: string }[] = [];
  for (const p of PRODUCTS) {
    const cat = cats.get(p.cat)!;
    const colors = COLORS[p.cat]!;
    const base = slug(p.title);
    const images = [1, 2, 3].map((n) => ({ ...writeImg(`${base}-${n}`, 800, 1000, colors, p.cat, n - 1), alt: p.title }));
    const doc = await createProduct(
      {
        title: p.title, description: `${p.title}. Lightweight, comfortable and perfect for daily wear or festive occasions. Sample product for testing.`,
        categoryId: String(cat._id), tags: [...p.tags, 'dummy'], material: p.mat, isAntiTarnish: Boolean(p.anti),
        price: p.price, compareAtPrice: p.was, variants: p.v, weightGrams: p.w, isFeatured: Boolean(p.feat), isNewArrival: Boolean(p.fresh), isActive: !p.hidden,
      },
      actor,
    );
    // local placeholder paths fail the (correct) https-URL validation, so attach them directly
    await Product.updateOne({ _id: doc._id }, { $set: { images } });
    doc.variants.forEach((v) => made.push({ sku: v.sku, id: String(doc._id), p, code: doc.code }));
  }
  const skuOf = (title: string, i = 0) => made.filter((m) => m.p.title === title)[i]!.sku;

  // ---- orders: every status, spread over the last 3 weeks
  const mk = (n: number, items: [string, number, number?][], pay: string, extra: object = {}) => {
    const c = CUSTOMERS[n % CUSTOMERS.length]!;
    return {
      customer: { name: c[0], phone: c[1] }, address: { name: c[0], phone: c[1], line1: c[2], district: c[3], city: c[4], state: 'Kerala', pincode: c[5] },
      items: items.map(([t, qty, i]) => ({ sku: skuOf(t, i ?? 0), qty })), paymentMethod: pay, paymentReference: pay === 'cash' ? undefined : `UTR${4000 + n}${n * 137}`,
      notes: '[dummy] sample order', ...extra,
    };
  };
  const by = { by: 'admin' as const, adminId: owner._id };
  const daysAgo = (d: number, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5);
  const backdate = async (id: unknown, d: number) => {
    const at = daysAgo(d);
    await Order.collection.updateOne({ _id: id } as never, { $set: { createdAt: at, 'statusHistory.0.at': at } });
  };
  const plan: { o: ReturnType<typeof mk>; path: [string, object?][]; age: number }[] = [
    { o: mk(0, [['Gold Plated Hoop Earrings', 1, 0], ['Pearl Drop Earrings', 1]], 'upi_manual'), path: [], age: 0 },
    { o: mk(1, [['Kerala Gold Look Bangle Set (4 pcs)', 1, 1]], 'upi_manual'), path: [], age: 1 },
    { o: mk(2, [['Rope Chain Necklace', 2, 0]], 'bank_transfer'), path: [['packed']], age: 2 },
    { o: mk(3, [['Bridal Kemp Necklace Set', 1]], 'upi_manual', { discount: rs(100) }), path: [['packed']], age: 3 },
    { o: mk(4, [['Silver Look Payal Anklet (pair)', 2]], 'upi_manual'), path: [['packed'], ['shipped', { trackingNumber: 'EE482910563IN' }]], age: 5 },
    { o: mk(5, [['Solitaire Stone Ring', 1, 1], ['Stackable Ring Trio', 1, 0]], 'cash'), path: [['packed'], ['shipped', { trackingNumber: 'EL770231984IN' }]], age: 7 },
    { o: mk(6, [['Gold Plated Hoop Earrings', 2, 1]], 'upi_manual'), path: [['packed'], ['shipped', { trackingNumber: 'EE119384726IN' }], ['delivered']], age: 12 },
    { o: mk(7, [['Pearl Choker Set', 1], ['Beaded Boho Anklet', 2, 0]], 'bank_transfer'), path: [['packed'], ['shipped', { trackingNumber: 'EE330982145IN' }], ['delivered']], age: 15 },
    { o: mk(0, [['Adjustable Floral Ring', 3]], 'upi_manual'), path: [['packed'], ['shipped', { trackingNumber: 'EL552019873IN' }], ['delivered']], age: 19 },
    { o: mk(1, [['Glass Bangle Box (12 pcs)', 2, 0]], 'upi_manual'), path: [['cancelled']], age: 9 },
    { o: mk(2, [['Rope Chain Necklace', 1, 1]], 'upi_manual'), path: [['packed'], ['shipped', { trackingNumber: 'EE908172364IN' }], ['delivered'], ['returned', { note: 'Customer did not like the length' }]], age: 17 },
  ];
  let createdOrders = 0;
  for (const { o, path: steps, age } of plan) {
    const created = await createManualOrder(o, actor);
    for (const [to, opts] of steps) await changeStatus(String(created._id), to as never, { ...by, ...(opts as object) });
    await backdate(created._id, age);
    createdOrders++;
  }
  // forced order on a 1-unit product (stock floors at 0 and gets flagged)
  const forced = await createManualOrder(mk(3, [['Minimal Bar Chain', 2]], 'upi_manual', { force: true, notes: '[dummy] forced: customer paid, stock was short' }), actor);
  await backdate(forced._id, 1);
  // phase-2 shaped order awaiting payment (website + razorpay), not created via phase 1 flow
  const pending = made.find((m) => m.p.title === 'Pearl Drop Earrings')!;
  const pd = (await Product.findOne({ 'variants.sku': pending.sku }).lean())!;
  const c = CUSTOMERS[4]!;
  await Order.create({
    orderNumber: `LUN-DUMMY-${Date.now().toString().slice(-6)}`, source: 'website', customer: { name: c[0], phone: `+91${c[1]}` },
    address: { name: c[0], phone: `+91${c[1]}`, line1: c[2], district: c[3], city: c[4], state: 'Kerala', pincode: c[5], country: 'IN' },
    items: [{ productId: pd._id, sku: pending.sku, code: pd.code, title: pd.title, price: pd.price, qty: 1 }],
    subtotal: pd.price, discount: 0, shippingFee: rs(60), codFee: 0, total: pd.price + rs(60), paymentMethod: 'razorpay',
    payment: { provider: 'razorpay', providerOrderId: 'order_dummy_001', status: 'pending' }, status: 'pending_payment',
    statusHistory: [{ status: 'pending_payment', at: daysAgo(0, 2), by: 'system' }], notes: '[dummy] phase-2 style order awaiting payment',
  });

  // ---- WhatsApp taps: ~60 over 14 days, weighted to the featured products
  const all = [...new Map(made.map((m) => [m.id, m])).values()];
  const clicks = Array.from({ length: 60 }, (_, i) => {
    const pick = all[Math.floor(Math.pow(Math.random(), 1.8) * all.length)]!;
    const v = made.filter((m) => m.id === pick.id);
    return { productId: pick.id, sku: v[i % v.length]!.sku, page: `/p/${slug(pick.p.title)}`, referrer: i % 3 ? 'https://www.instagram.com/' : undefined, userAgent: 'Mozilla/5.0 (Linux; Android 14) Mobile', at: daysAgo(Math.random() * 14, Math.random() * 20) };
  });
  await WhatsappClick.insertMany(clicks);

  // ---- banners (stored; home carousel UI comes later)
  const hero = [['Festive collection', 'bangles', 'sets'], ['New arrivals', 'earrings', 'earrings'], ['Anti-tarnish range', 'chains', 'chains']] as const;
  await Banner.deleteMany({ 'image.publicId': /^dummy\// });
  for (const [i, [, colorKey, link]] of hero.entries()) {
    await Banner.create({ position: 'home_hero', sortOrder: i, isActive: true, link: `/c/${link}`, image: writeImg(`hero-${i + 1}`, 1600, 600, COLORS[colorKey]!, 'banner'), mobileImage: writeImg(`hero-${i + 1}-m`, 800, 1000, COLORS[colorKey]!, 'banner') });
  }
  await Banner.create({ position: 'home_strip', sortOrder: 0, isActive: true, link: '/c/anklets', image: writeImg('strip-1', 1600, 300, COLORS.anklets!, 'banner') });
  await Banner.create({ position: 'home_hero', sortOrder: 9, isActive: false, image: writeImg('hero-hidden', 1600, 600, COLORS.rings!, 'banner') });

  // ---- settings
  await updateSettings(
    { shippingFee: rs(60), freeShippingAbove: rs(1000), upiId: 'lunara@upi', lowStockThreshold: 3,
      contact: { email: 'hello@lunara.example', phone: '+91 98470 00000', address: 'Lunara Jewellery, Main Road, Kochi, Kerala 682001', instagram: 'https://instagram.com/lunara.example' } },
    actor,
  );

  console.log(`Created ${PRODUCTS.length} products (${PRODUCTS.filter((p) => p.hidden).length} hidden), ${createdOrders + 2} orders, ${clicks.length} WhatsApp taps, 4 banners, sample settings.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
