type Condition = "new" | "secondhand" | "gifted" | "unknown";
type AiStatus = "pending" | "completed" | "failed" | "skipped";
type DetectedStatus = "pending" | "matched" | "created" | "skipped";
type WearSource = "outfit_upload" | "manual";

type WardrobeItem = {
  id: string;
  userId: string;
  name: string;
  brand: string | null;
  category: string;
  color: string | null;
  purchasePriceCents: number | null;
  purchaseDate: string | null;
  condition: Condition | null;
  estimatedResaleValueCents: number | null;
  notes: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type Outfit = {
  id: string;
  userId: string;
  outfitDate: string;
  imageUrl: string;
  aiStatus: AiStatus;
  aiRawResponse: unknown | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type DetectedItem = {
  id: string;
  outfitId: string;
  userId: string;
  category: string;
  description: string | null;
  color: string | null;
  suggestedLabel: string | null;
  confidence: number | null;
  aiBrandGuess: string | null;
  aiBrandConfidence: number | null;
  notes: string | null;
  status: DetectedStatus;
  wardrobeItemId: string | null;
  createdAt: string;
  updatedAt: string;
};

type WearEvent = {
  id: string;
  userId: string;
  wardrobeItemId: string;
  outfitId: string | null;
  wearDate: string;
  source: WearSource;
  createdAt: string;
};

type User = { id: string; email: string; createdAt: string };
type View = "landing" | "login" | "dashboard" | "upload" | "outfits" | "outfit" | "item";

type AppState = {
  users: User[];
  currentUserId: string | null;
  wardrobeItems: WardrobeItem[];
  outfits: Outfit[];
  detectedItems: DetectedItem[];
  wearEvents: WearEvent[];
};

type Metrics = {
  wearCount: number;
  costPerWearCents: number | null;
  netCostPerWearIfSoldCents: number | null;
  daysOwned: number | null;
  statusLabel: string;
};

const STORAGE_KEY = "patina-mvp-state-v1";
const CATEGORIES = ["top", "t-shirt", "shirt", "knitwear", "outerwear", "pants", "jeans", "shorts", "skirt", "dress", "shoes", "bag", "hat", "accessory", "jewelry", "other"];
const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Missing #app root");
const app = root;

const uid = () => crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const centsFromDollars = (value: FormDataEntryValue | null) => {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const parsed = Number(text.replace(/[$,]/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
};
const dollars = (cents: number | null) => cents === null ? null : `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char] ?? char));
const formatDate = (date: string | null) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Not added";
const daysBetween = (from: string, to = today()) => Math.max(0, Math.floor((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000));

function seedState(): AppState {
  const userId = uid();
  const createdAt = now();
  const sampleImage = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 900 1200'><rect width='900' height='1200' fill='#e7dfd2'/><rect x='280' y='150' width='340' height='330' rx='70' fill='#91a3ad'/><rect x='240' y='470' width='420' height='430' rx='45' fill='#171717'/><rect x='285' y='870' width='130' height='230' rx='45' fill='#111'/><rect x='485' y='870' width='130' height='230' rx='45' fill='#111'/><text x='450' y='1125' text-anchor='middle' font-family='Arial' font-size='42' fill='#6f675c'>sample outfit</text></svg>`);
  const itemSpecs = [
    ["Auralee wool shirt", "Auralee", "shirt", "blue", 22000, "2025-10-01", 12000, 8],
    ["Prada trousers", "Prada", "pants", "black", 50000, "2025-08-15", 35000, 3],
    ["Lemaire derbies", "Lemaire", "shoes", "black", 65000, "2025-06-01", 30000, 22],
    ["Uniqlo white tee", "Uniqlo", "t-shirt", "white", 2000, "2025-07-01", null, 30]
  ] as const;
  const wardrobeItems: WardrobeItem[] = itemSpecs.map(([name, brand, category, color, price, purchaseDate, resale]) => ({
    id: uid(), userId, name, brand, category, color, purchasePriceCents: price, purchaseDate, condition: "unknown", estimatedResaleValueCents: resale, notes: "Seeded MVP wardrobe item.", imageUrl: null, createdAt, updatedAt: createdAt, deletedAt: null
  }));
  const outfits: Outfit[] = [{ id: uid(), userId, outfitDate: "2026-05-28", imageUrl: sampleImage, aiStatus: "completed", aiRawResponse: null, createdAt, updatedAt: createdAt, deletedAt: null }];
  const wearEvents: WearEvent[] = [];
  wardrobeItems.forEach((item, index) => {
    const count = itemSpecs[index][7];
    for (let i = 0; i < count; i++) {
      const date = new Date("2025-10-01T00:00:00");
      date.setDate(date.getDate() + i * 5 + index);
      wearEvents.push({ id: uid(), userId, wardrobeItemId: item.id, outfitId: i === 0 ? outfits[0].id : null, wearDate: date.toISOString().slice(0, 10), source: i === 0 ? "outfit_upload" : "manual", createdAt });
    }
  });
  return { users: [{ id: userId, email: "demo@patina.local", createdAt }], currentUserId: userId, wardrobeItems, outfits, detectedItems: [], wearEvents };
}

let state = loadState();
let route: { view: View; id?: string } = parseRoute();
let toast = "";
let uploadDraft: { outfitId: string; imageUrl: string } | null = null;

function loadState(): AppState {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return seedState();
  try { return JSON.parse(stored) as AppState; } catch { return seedState(); }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function currentUser() { return state.users.find(u => u.id === state.currentUserId) ?? null; }
function userItems() { const user = currentUser(); return user ? state.wardrobeItems.filter(i => i.userId === user.id && !i.deletedAt) : []; }
function userOutfits() { const user = currentUser(); return user ? state.outfits.filter(o => o.userId === user.id && !o.deletedAt).sort((a, b) => b.outfitDate.localeCompare(a.outfitDate)) : []; }
function itemWears(itemId: string) { return state.wearEvents.filter(w => w.wardrobeItemId === itemId && w.userId === state.currentUserId).sort((a, b) => b.wearDate.localeCompare(a.wearDate)); }

function parseRoute() {
  const hash = location.hash.replace(/^#/, "");
  const [view, id] = hash.split("/");
  if (["login", "dashboard", "upload", "outfits", "outfit", "item"].includes(view)) return { view: view as View, id };
  return { view: currentUser() ? "dashboard" : "landing" as View };
}
function navigate(view: View, id?: string) { location.hash = id ? `${view}/${id}` : view; }
window.addEventListener("hashchange", () => { route = parseRoute(); render(); });

function metricsFor(item: WardrobeItem): Metrics {
  const wearCount = itemWears(item.id).length;
  const costPerWearCents = item.purchasePriceCents !== null && wearCount > 0 ? Math.round(item.purchasePriceCents / wearCount) : null;
  const netCostPerWearIfSoldCents = item.purchasePriceCents !== null && item.estimatedResaleValueCents !== null && wearCount > 0 ? Math.round((item.purchasePriceCents - item.estimatedResaleValueCents) / wearCount) : null;
  const daysOwned = item.purchaseDate ? daysBetween(item.purchaseDate) : null;
  const createdDays = daysBetween(item.createdAt.slice(0, 10));
  let statusLabel = "Earning its place";
  if (item.purchasePriceCents !== null && item.estimatedResaleValueCents !== null && wearCount <= 3 && item.estimatedResaleValueCents >= item.purchasePriceCents * 0.5) statusLabel = "Potential resale candidate";
  else if (item.purchaseDate && daysOwned !== null && daysOwned > 90 && wearCount <= 2 && (item.purchasePriceCents ?? 0) >= 10000) statusLabel = "Underused";
  else if (wearCount >= 20) statusLabel = "Well worn";
  else if (costPerWearCents !== null && costPerWearCents <= 1000 && wearCount >= 5) statusLabel = "Great value";
  else if (wearCount >= 10) statusLabel = "Wardrobe staple";
  else if (createdDays < 30 || (item.purchaseDate && daysOwned !== null && daysOwned < 30)) statusLabel = "Still new";
  return { wearCount, costPerWearCents, netCostPerWearIfSoldCents, daysOwned, statusLabel };
}

function createWearEvent(itemId: string, outfitId: string | null, wearDate: string, source: WearSource) {
  const user = currentUser();
  if (!user) return { created: false, message: "Please sign in." };
  const duplicate = state.wearEvents.some(w => w.userId === user.id && w.wardrobeItemId === itemId && w.wearDate === wearDate);
  if (duplicate) return { created: false, message: "Already logged today — this piece keeps earning its place." };
  state.wearEvents.push({ id: uid(), userId: user.id, wardrobeItemId: itemId, outfitId, wearDate, source, createdAt: now() });
  saveState();
  return { created: true, message: "Worn again. This piece is building history." };
}

function analyzeOutfitImage(fileName: string): Array<Omit<DetectedItem, "id" | "outfitId" | "userId" | "status" | "wardrobeItemId" | "createdAt" | "updatedAt">> {
  const lower = fileName.toLowerCase();
  const base = [
    { category: "top", description: "visible upper layer", color: "neutral", suggestedLabel: "neutral top", confidence: 0.74, aiBrandGuess: null, aiBrandConfidence: null, notes: "No visible branding; brand cannot be determined from image." },
    { category: "pants", description: "dark trousers or jeans", color: "dark", suggestedLabel: "dark trousers", confidence: 0.7, aiBrandGuess: null, aiBrandConfidence: null, notes: "Generic clothing slot detected for user confirmation." },
    { category: "shoes", description: "dark shoes", color: "dark", suggestedLabel: "dark shoes", confidence: 0.66, aiBrandGuess: null, aiBrandConfidence: null, notes: "Brand unknown without visible evidence." }
  ];
  if (lower.includes("dress")) base.splice(0, 2, { category: "dress", description: "single-piece dress", color: "neutral", suggestedLabel: "neutral dress", confidence: 0.78, aiBrandGuess: null, aiBrandConfidence: null, notes: "Detected as a dress-like silhouette." });
  if (lower.includes("bag")) base.push({ category: "bag", description: "carried bag", color: "unknown", suggestedLabel: "bag", confidence: 0.62, aiBrandGuess: null, aiBrandConfidence: null, notes: "Only include if visible in the uploaded photo." });
  return base;
}

function layout(content: string) {
  const user = currentUser();
  return `
    <div class="shell">
      <header class="topbar">
        <button class="brand" data-nav="dashboard" aria-label="Patina home"><span>Patina</span><small>Understand what you actually wear.</small></button>
        <nav>
          ${user ? `<button data-nav="dashboard">Wardrobe</button><button data-nav="upload">Upload</button><button data-nav="outfits">Outfits</button><button data-action="logout">Log out</button>` : `<button data-nav="login">Login</button>`}
        </nav>
      </header>
      ${toast ? `<div class="toast">${escapeHtml(toast)}</div>` : ""}
      ${content}
    </div>`;
}

function landing() { return layout(`
  <main class="hero">
    <section>
      <p class="eyebrow">Private wardrobe archive</p>
      <h1>Patina — Understand what you actually wear.</h1>
      <p class="lede">Turn fit pics into wear history, cost-per-wear, and quiet insight into the pieces that earn their place.</p>
      <div class="actions"><button class="primary" data-nav="login">Continue</button><button data-nav="dashboard">Explore demo</button></div>
    </section>
    <section class="editorial-card"><p>Repeated wear is not a compromise.</p><h2>It is the signal that an item is becoming part of your real style.</h2></section>
  </main>`); }

function login() { return layout(`
  <main class="auth-card">
    <p class="eyebrow">Patina</p><h1>Understand what you actually wear.</h1>
    <p>Turn fit pics into a private wear history for your wardrobe.</p>
    <form data-form="login"><label>Email<input name="email" type="email" required placeholder="you@example.com"></label><label>Password<input name="password" type="password" required minlength="4" placeholder="••••••••"></label><button class="primary">Continue</button></form>
    <p class="muted">MVP auth is stored locally for this demo; Supabase-ready schema is included for production.</p>
  </main>`); }

function summary() {
  const items = userItems();
  const totalWears = state.wearEvents.filter(w => w.userId === state.currentUserId).length;
  const priced = items.map(metricsFor).filter(m => m.costPerWearCents !== null) as (Metrics & { costPerWearCents: number })[];
  const average = priced.length ? Math.round(priced.reduce((sum, m) => sum + m.costPerWearCents, 0) / priced.length) : null;
  const most = [...items].sort((a, b) => metricsFor(b).wearCount - metricsFor(a).wearCount)[0];
  return `
    <div class="summary-grid">
      <article><span>Total wardrobe items</span><strong>${items.length}</strong></article>
      <article><span>Total wears logged</span><strong>${totalWears}</strong></article>
      <article><span>Average cost-per-wear</span><strong>${dollars(average) ?? "Add prices"}</strong></article>
      <article><span>Most worn item</span><strong>${most ? escapeHtml(most.name) : "Start with one fit"}</strong></article>
    </div>`;
}

function itemCard(item: WardrobeItem) {
  const m = metricsFor(item);
  return `<article class="item-card ${m.wearCount >= 10 ? "staple" : ""}">
    <div class="item-art">${escapeHtml((item.brand || item.name).slice(0, 2).toUpperCase())}</div>
    <div class="item-body"><div><p class="pill">${escapeHtml(m.statusLabel)}</p><h3>${escapeHtml(item.name)}</h3><p>${[item.brand, item.color, item.category].filter(Boolean).map(escapeHtml).join(" · ")}</p></div>
    <div class="metrics"><span><strong>${m.wearCount}</strong> wears</span><span><strong>${dollars(m.costPerWearCents) ?? "Add what you paid"}</strong> per wear</span></div>
    <p class="warm-copy">${m.wearCount >= 20 ? "Well worn, and still working." : m.wearCount >= 10 ? "A true staple in the making." : m.wearCount > 0 ? "This piece keeps earning its place." : "This piece is waiting for its first logged wear."}</p>
    <button data-nav="item" data-id="${item.id}">View history</button></div>
  </article>`;
}

function dashboard() {
  const params = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const sort = params.get("sort") ?? "most-worn";
  const category = params.get("category") ?? "";
  const brand = params.get("brand") ?? "";
  const status = params.get("status") ?? "";
  let items = userItems().filter(i => (!category || i.category === category) && (!brand || i.brand === brand) && (!status || metricsFor(i).statusLabel === status));
  items = items.sort((a, b) => {
    const ma = metricsFor(a), mb = metricsFor(b);
    if (sort === "least-worn") return ma.wearCount - mb.wearCount;
    if (sort === "highest-cpw") return (mb.costPerWearCents ?? -1) - (ma.costPerWearCents ?? -1);
    if (sort === "lowest-cpw") return (ma.costPerWearCents ?? Infinity) - (mb.costPerWearCents ?? Infinity);
    if (sort === "newest") return b.createdAt.localeCompare(a.createdAt);
    if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
    return mb.wearCount - ma.wearCount;
  });
  const brands = [...new Set(userItems().map(i => i.brand).filter(Boolean))] as string[];
  const statuses = [...new Set(userItems().map(i => metricsFor(i).statusLabel))];
  return layout(`<main>
    <section class="page-title"><p class="eyebrow">Your wardrobe</p><h1>A record of what you wear, keep, and return to.</h1><button class="primary" data-nav="upload">Upload fit pic</button></section>
    ${summary()}
    ${insights()}
    <section class="controls"><select data-filter="sort">${option("most-worn", "Most worn", sort)}${option("least-worn", "Least worn", sort)}${option("highest-cpw", "Highest cost-per-wear", sort)}${option("lowest-cpw", "Lowest cost-per-wear", sort)}${option("newest", "Newest", sort)}${option("oldest", "Oldest", sort)}</select><select data-filter="category"><option value="">All categories</option>${CATEGORIES.map(c => option(c, c, category)).join("")}</select><select data-filter="brand"><option value="">All brands</option>${brands.map(b => option(b, b, brand)).join("")}</select><select data-filter="status"><option value="">All labels</option>${statuses.map(s => option(s, s, status)).join("")}</select></section>
    <section class="item-grid">${items.length ? items.map(itemCard).join("") : emptyWardrobe()}</section>
  </main>`); }
function option(value: string, label: string, selected: string) { return `<option value="${escapeHtml(value)}" ${value === selected ? "selected" : ""}>${escapeHtml(label)}</option>`; }
function emptyWardrobe() { return `<article class="empty"><h2>Start with one fit.</h2><p>Upload a fit pic and Patina will help you build a private history of what you actually wear.</p><button class="primary" data-nav="upload">Upload fit pic</button></article>`; }
function insights() {
  const items = userItems();
  if (!items.length) return "";
  const most = [...items].sort((a, b) => metricsFor(b).wearCount - metricsFor(a).wearCount)[0];
  const best = [...items].filter(i => metricsFor(i).costPerWearCents !== null).sort((a, b) => (metricsFor(a).costPerWearCents ?? 0) - (metricsFor(b).costPerWearCents ?? 0))[0];
  const under = items.find(i => metricsFor(i).statusLabel === "Underused") ?? items.find(i => metricsFor(i).wearCount <= 3);
  const resale = items.find(i => metricsFor(i).statusLabel === "Potential resale candidate");
  const cards = [
    most && ["Most worn", `${most.name} is becoming a staple — ${metricsFor(most).wearCount} wears and still building history.`],
    best && ["Best value", `${best.name} is your best value piece at ${dollars(metricsFor(best).costPerWearCents)} per wear.`],
    under && ["Worth another wear", `${under.name} may deserve another wear: ${metricsFor(under).wearCount} wears so far.`],
    resale && ["If sold today", `${resale.name} has resale context without turning your wardrobe into a marketplace.`]
  ].filter(Boolean) as string[][];
  return `<section class="insights">${cards.map(([title, copy]) => `<article><p>${escapeHtml(title)}</p><h3>${escapeHtml(copy)}</h3></article>`).join("")}</section>`;
}

function upload() { return layout(`<main>
  <section class="page-title"><p class="eyebrow">Upload fit pic</p><h1>Reading your outfit starts a private wear history.</h1><p>Your outfit photos are private and used only to help identify clothing items in your wardrobe.</p></section>
  <form class="upload-card" data-form="upload"><label>Fit pic<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required></label><label>Outfit date<input name="outfitDate" type="date" value="${today()}" required></label><button class="primary">Analyze outfit</button><p class="muted">If AI analysis fails, your outfit still exists and you can manually add items.</p></form>
</main>`); }

function outfitList() { const outfits = userOutfits(); return layout(`<main><section class="page-title"><p class="eyebrow">Outfit history</p><h1>A private visual journal of what you wore.</h1><button class="primary" data-nav="upload">Upload fit pic</button></section><section class="outfit-grid">${outfits.length ? outfits.map(outfitCard).join("") : `<article class="empty"><h2>No outfits yet.</h2><p>Upload your first fit pic to start building your wardrobe history.</p></article>`}</section></main>`); }
function outfitCard(outfit: Outfit) { const items = state.wearEvents.filter(w => w.outfitId === outfit.id).map(w => state.wardrobeItems.find(i => i.id === w.wardrobeItemId)?.name).filter(Boolean); return `<article class="outfit-card"><img src="${outfit.imageUrl}" alt="Outfit from ${outfit.outfitDate}"><div><p class="pill">${formatDate(outfit.outfitDate)}</p><h3>${items.length ? items.map(escapeHtml).join(" · ") : "Confirm what you wore"}</h3><button data-nav="outfit" data-id="${outfit.id}">Open outfit</button></div></article>`; }

function outfitDetail(id?: string) {
  const outfit = state.outfits.find(o => o.id === id && o.userId === state.currentUserId);
  if (!outfit) return layout(`<main>${emptyWardrobe()}</main>`);
  const detections = state.detectedItems.filter(d => d.outfitId === outfit.id);
  const worn = state.wearEvents.filter(w => w.outfitId === outfit.id).map(w => state.wardrobeItems.find(i => i.id === w.wardrobeItemId)).filter(Boolean) as WardrobeItem[];
  return layout(`<main><section class="detail-grid"><div><img class="detail-image" src="${outfit.imageUrl}" alt="Uploaded outfit"><form data-form="outfit-date" data-id="${outfit.id}" class="inline-form"><label>Outfit date<input name="outfitDate" type="date" value="${outfit.outfitDate}"></label><button>Save changes</button></form></div><div><p class="eyebrow">Confirm outfit items</p><h1>Patina found a few pieces. Confirm what you wore.</h1><p class="muted">AI status: ${outfit.aiStatus}. Brand guesses stay blank unless there is visible evidence.</p>${detections.map(detectedCard).join("")}<form data-form="manual-detected" data-id="${outfit.id}" class="manual-card"><h3>Add item manually</h3>${itemFields({ category: "other" })}<button class="primary">Create and log wear</button></form><h2>Logged for this outfit</h2>${worn.length ? worn.map(i => `<p class="logged"><button data-nav="item" data-id="${i.id}">${escapeHtml(i.name)}</button><button data-action="remove-outfit-wear" data-outfit="${outfit.id}" data-item="${i.id}">Remove</button></p>`).join("") : `<p class="muted">No confirmed items yet.</p>`}</div></section></main>`); }
function detectedCard(d: DetectedItem) { const items = userItems(); return `<article class="detected"><p class="pill">${escapeHtml(d.status)}</p><h3>${escapeHtml(d.suggestedLabel ?? d.description ?? d.category)}</h3><p>${escapeHtml(d.category)} · ${escapeHtml(d.color ?? "unknown color")} · ${Math.round((d.confidence ?? 0) * 100)}% confidence</p><p class="muted">${escapeHtml(d.notes ?? "No visible brand evidence.")}</p>${d.status === "pending" ? `<form data-form="match" data-id="${d.id}"><select name="wardrobeItemId"><option value="">Match existing item</option>${items.map(i => option(i.id, `${i.name}${i.brand ? ` — ${i.brand}` : ""}`, "")).join("")}</select><button>Match & log wear</button></form><details><summary>Create new wardrobe item</summary><form data-form="create-from-detected" data-id="${d.id}">${itemFields({ name: d.suggestedLabel ?? "", category: d.category, color: d.color ?? "" })}<button class="primary">Save item</button></form></details><button data-action="skip-detected" data-id="${d.id}">Skip item</button>` : `<p class="warm-copy">Your outfit is saved. These pieces are building history.</p>`}</article>`; }

function itemFields(values: Partial<WardrobeItem> = {}) { return `<div class="form-grid"><label>Item name<input name="name" required value="${escapeHtml(values.name ?? "")}"></label><label>Brand<input name="brand" value="${escapeHtml(values.brand ?? "")}"></label><label>Category<select name="category">${CATEGORIES.map(c => option(c, c, values.category ?? "other")).join("")}</select></label><label>Color<input name="color" value="${escapeHtml(values.color ?? "")}"></label><label>Purchase price<input name="purchasePrice" inputmode="decimal" value="${values.purchasePriceCents ? values.purchasePriceCents / 100 : ""}" placeholder="Add what you paid"></label><label>Purchase date<input name="purchaseDate" type="date" value="${values.purchaseDate ?? ""}"></label><label>Condition<select name="condition">${["unknown", "new", "secondhand", "gifted"].map(c => option(c, c, values.condition ?? "unknown")).join("")}</select></label><label>Estimated resale value<input name="estimatedResaleValue" inputmode="decimal" value="${values.estimatedResaleValueCents ? values.estimatedResaleValueCents / 100 : ""}"></label><label class="wide">Notes<textarea name="notes">${escapeHtml(values.notes ?? "")}</textarea></label></div>`; }
function itemFromForm(form: HTMLFormElement, existing?: WardrobeItem): WardrobeItem {
  const fd = new FormData(form), user = currentUser();
  if (!user) throw new Error("No user");
  const timestamp = now();
  return { id: existing?.id ?? uid(), userId: user.id, name: String(fd.get("name") ?? "").trim(), brand: String(fd.get("brand") ?? "").trim() || null, category: String(fd.get("category") || "other"), color: String(fd.get("color") ?? "").trim() || null, purchasePriceCents: centsFromDollars(fd.get("purchasePrice")), purchaseDate: String(fd.get("purchaseDate") || "") || null, condition: String(fd.get("condition") || "unknown") as Condition, estimatedResaleValueCents: centsFromDollars(fd.get("estimatedResaleValue")), notes: String(fd.get("notes") ?? "").trim() || null, imageUrl: existing?.imageUrl ?? null, createdAt: existing?.createdAt ?? timestamp, updatedAt: timestamp, deletedAt: existing?.deletedAt ?? null };
}

function itemDetail(id?: string) {
  const item = state.wardrobeItems.find(i => i.id === id && i.userId === state.currentUserId && !i.deletedAt);
  if (!item) return layout(`<main><article class="empty"><h2>Item not found.</h2></article></main>`);
  const m = metricsFor(item), wears = itemWears(item.id);
  const relatedOutfits = wears.map(w => state.outfits.find(o => o.id === w.outfitId)).filter(Boolean) as Outfit[];
  return layout(`<main><section class="item-detail"><div class="large-item-art">${escapeHtml((item.brand || item.name).slice(0, 2).toUpperCase())}</div><div><p class="pill">${escapeHtml(m.statusLabel)}</p><h1>${escapeHtml(item.name)}</h1><p>${[item.brand, item.color, item.category].filter(Boolean).map(escapeHtml).join(" · ")}</p><p class="warm-copy">This piece has been worn ${m.wearCount} times${item.purchaseDate ? ` since ${formatDate(item.purchaseDate)}` : ""}. It keeps earning its place in your wardrobe.</p><div class="summary-grid small"><article><span>Wear count</span><strong>${m.wearCount}</strong></article><article><span>Cost-per-wear</span><strong>${dollars(m.costPerWearCents) ?? "Add purchase price"}</strong></article><article><span>If sold today</span><strong>${dollars(m.netCostPerWearIfSoldCents) ?? "Add resale value"}</strong></article><article><span>Days owned</span><strong>${m.daysOwned ?? "—"}</strong></article></div></div></section><section class="two-col"><article class="panel"><h2>Edit item</h2><form data-form="edit-item" data-id="${item.id}">${itemFields(item)}<button class="primary">Save item</button><button type="button" data-action="delete-item" data-id="${item.id}">Delete item</button></form></article><article class="panel"><h2>Wear history</h2><form data-form="manual-wear" data-id="${item.id}" class="inline-form"><label>Add wear<input name="wearDate" type="date" value="${today()}"></label><button>Log wear</button></form>${wears.length ? wears.map(w => `<p class="logged"><span>${formatDate(w.wearDate)} · ${w.source === "manual" ? "Manual" : "Outfit upload"}</span><button data-action="remove-wear" data-id="${w.id}">Remove</button></p>`).join("") : `<p class="muted">This piece is waiting for its first logged wear.</p>`}<h3>Outfit history</h3>${relatedOutfits.map(outfitCard).join("") || `<p class="muted">Manual wears appear here as history; upload fit pics to build the visual archive.</p>`}</article></section></main>`); }

function render() {
  if (!currentUser() && !["landing", "login"].includes(route.view)) route = { view: "login" };
  const views: Record<View, () => string> = { landing, login, dashboard, upload, outfits: outfitList, outfit: () => outfitDetail(route.id), item: () => itemDetail(route.id) };
  app.innerHTML = views[route.view]();
}

app.addEventListener("click", event => {
  const target = event.target as HTMLElement;
  const nav = target.closest<HTMLElement>("[data-nav]");
  if (nav) { navigate(nav.dataset.nav as View, nav.dataset.id); return; }
  const action = target.closest<HTMLElement>("[data-action]");
  if (!action) return;
  if (action.dataset.action === "logout") { state.currentUserId = null; saveState(); toast = "Logged out."; navigate("login"); }
  if (action.dataset.action === "skip-detected") { const d = state.detectedItems.find(x => x.id === action.dataset.id); if (d) { d.status = "skipped"; d.updatedAt = now(); saveState(); toast = "Skipped. You can always add it manually."; render(); } }
  if (action.dataset.action === "remove-wear") { state.wearEvents = state.wearEvents.filter(w => w.id !== action.dataset.id); saveState(); toast = "Wear removed."; render(); }
  if (action.dataset.action === "remove-outfit-wear") { state.wearEvents = state.wearEvents.filter(w => !(w.outfitId === action.dataset.outfit && w.wardrobeItemId === action.dataset.item)); saveState(); toast = "Removed from outfit and wear history."; render(); }
  if (action.dataset.action === "delete-item") { const item = state.wardrobeItems.find(i => i.id === action.dataset.id); if (item) { item.deletedAt = now(); item.updatedAt = now(); saveState(); toast = "Item archived without judgment."; navigate("dashboard"); } }
});

app.addEventListener("change", event => {
  const target = event.target as HTMLSelectElement;
  if (!target.matches("[data-filter]")) return;
  const selects = [...app.querySelectorAll<HTMLSelectElement>("[data-filter]")];
  const params = new URLSearchParams();
  selects.forEach(select => { if (select.value) params.set(select.dataset.filter!, select.value); });
  location.hash = `dashboard?${params.toString()}`;
});

app.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  const kind = form.dataset.form;
  const user = currentUser();
  if (kind === "login") {
    const email = String(new FormData(form).get("email") ?? "").toLowerCase();
    let found = state.users.find(u => u.email === email);
    if (!found) { found = { id: uid(), email, createdAt: now() }; state.users.push(found); }
    state.currentUserId = found.id; saveState(); toast = "Welcome to your private wardrobe archive."; navigate("dashboard"); return;
  }
  if (!user) { navigate("login"); return; }
  if (kind === "upload") {
    const fd = new FormData(form); const file = fd.get("image") as File;
    if (!file || file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast = "Please choose a jpg, png, or webp under 10 MB."; render(); return; }
    const imageUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
    const outfit: Outfit = { id: uid(), userId: user.id, outfitDate: String(fd.get("outfitDate") || today()), imageUrl, aiStatus: "pending", aiRawResponse: null, createdAt: now(), updatedAt: now(), deletedAt: null };
    state.outfits.push(outfit);
    try { const detected = analyzeOutfitImage(file.name); outfit.aiStatus = "completed"; outfit.aiRawResponse = { items: detected }; state.detectedItems.push(...detected.map(d => ({ ...d, id: uid(), outfitId: outfit.id, userId: user.id, status: "pending" as DetectedStatus, wardrobeItemId: null, createdAt: now(), updatedAt: now() }))); toast = "We found a few pieces. Confirm what you wore."; } catch { outfit.aiStatus = "failed"; toast = "AI analysis failed, but your outfit is saved. Add items manually."; }
    saveState(); navigate("outfit", outfit.id); return;
  }
  if (kind === "match") {
    const detected = state.detectedItems.find(d => d.id === form.dataset.id && d.userId === user.id); const itemId = String(new FormData(form).get("wardrobeItemId") || ""); const outfit = detected && state.outfits.find(o => o.id === detected.outfitId);
    if (detected && itemId && outfit) { detected.wardrobeItemId = itemId; detected.status = "matched"; detected.updatedAt = now(); const result = createWearEvent(itemId, outfit.id, outfit.outfitDate, "outfit_upload"); toast = result.message; saveState(); render(); } return;
  }
  if (kind === "create-from-detected") {
    const detected = state.detectedItems.find(d => d.id === form.dataset.id && d.userId === user.id); const outfit = detected && state.outfits.find(o => o.id === detected.outfitId);
    if (detected && outfit) { const item = itemFromForm(form); state.wardrobeItems.push(item); detected.wardrobeItemId = item.id; detected.status = "created"; detected.updatedAt = now(); const result = createWearEvent(item.id, outfit.id, outfit.outfitDate, "outfit_upload"); toast = result.created ? "Your outfit is saved. These pieces are building history." : result.message; saveState(); render(); } return;
  }
  if (kind === "manual-detected") { const outfit = state.outfits.find(o => o.id === form.dataset.id && o.userId === user.id); if (outfit) { const item = itemFromForm(form); state.wardrobeItems.push(item); const result = createWearEvent(item.id, outfit.id, outfit.outfitDate, "outfit_upload"); toast = result.message; saveState(); render(); } return; }
  if (kind === "edit-item") { const index = state.wardrobeItems.findIndex(i => i.id === form.dataset.id && i.userId === user.id); if (index >= 0) { state.wardrobeItems[index] = itemFromForm(form, state.wardrobeItems[index]); saveState(); toast = "Item updated."; render(); } return; }
  if (kind === "manual-wear") { const wearDate = String(new FormData(form).get("wearDate") || today()); const result = createWearEvent(form.dataset.id!, null, wearDate, "manual"); toast = result.message; render(); return; }
  if (kind === "outfit-date") { const outfit = state.outfits.find(o => o.id === form.dataset.id && o.userId === user.id); if (outfit) { outfit.outfitDate = String(new FormData(form).get("outfitDate") || outfit.outfitDate); outfit.updatedAt = now(); state.wearEvents.filter(w => w.outfitId === outfit.id).forEach(w => w.wearDate = outfit.outfitDate); saveState(); toast = "Outfit date updated."; render(); } }
});

render();
