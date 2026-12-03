// Refreshes the opportunity listings in /data from official government sources.
// Runs automatically every day via GitHub Actions (.github/workflows/update-feeds.yml).
// Needs Node 18+. No packages to install.
// If a source is down, its previous listings are kept, so the site never goes blank.

import fs from "node:fs/promises";

const DATA = new URL("../data/", import.meta.url);
const HEADERS = { "User-Agent": "ameerah-balogun-website-feeds/1.0", Accept: "application/json" };
const DAY = 864e5;
const clean = s => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const isoDay = d => d.toISOString().slice(0, 19);
const ago = n => new Date(Date.now() - n * DAY);
const open = i => !i.closes || new Date(i.closes).getTime() > Date.now() - DAY;

async function getJSON(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...HEADERS, ...(opts.headers || {}) }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} — ${url.replace(/api_key=[^&]+/, "api_key=***")}`);
  return r.json();
}
async function readOld(name) {
  try { return JSON.parse(await fs.readFile(new URL(`${name}.json`, DATA), "utf8")); } catch { return { items: [] }; }
}
async function save(name, obj) {
  await fs.writeFile(new URL(`${name}.json`, DATA), JSON.stringify(obj, null, 1) + "\n");
  console.log(`✔ ${name}: ${obj.items.length} listings`);
}
function finish(items, max = 80) {
  const seen = new Set();
  return items
    .filter(i => i.title && i.url && open(i))
    .filter(i => (seen.has(i.url) ? false : seen.add(i.url)))
    .sort((a, b) => String(b.posted || "").localeCompare(String(a.posted || "")))
    .slice(0, max);
}
// Run one source; on failure log it and return null so old data is kept.
async function attempt(label, fn) {
  try { return await fn(); } catch (err) { console.warn(`✖ ${label}: ${err.message}`); return null; }
}

/* ---------- UK: Contracts Finder + Find a Tender (OCDS) ---------- */
function ocdsItem(r, source) {
  const t = r.tender || {};
  const buyer = r.buyer?.name || (r.parties || []).find(p => (p.roles || []).includes("buyer"))?.name;
  const v = t.value || t.minValue;
  let url = "";
  if (source === "Contracts Finder") {
    const g = String(r.id || r.ocid || "").match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    url = g ? `https://www.contractsfinder.service.gov.uk/Notice/${g[0]}` : "";
  } else {
    const m = String(r.id || "").match(/^\d+-\d{4}/);
    url = m ? `https://www.find-tender.service.gov.uk/Notice/${m[0]}` : "";
  }
  return {
    title: clean(t.title || r.title),
    org: clean(buyer),
    closes: t.tenderPeriod?.endDate || null,
    value: v && v.amount > 1 ? { amount: v.amount, currency: v.currency || "GBP" } : null,
    posted: r.date || null,
    url, source,
    text: clean(t.description).slice(0, 300)
  };
}
async function ukTenders() {
  const from = isoDay(ago(7));
  const cf = await attempt("Contracts Finder", async () => {
    const j = await getJSON(`https://www.contractsfinder.service.gov.uk/Published/Notices/OCDS/Search?publishedFrom=${from}&stages=tender&limit=100`);
    return (j.releases || []).filter(r => (r.tag || []).some(t => /^tender/.test(t))).map(r => ocdsItem(r, "Contracts Finder"));
  });
  const fts = await attempt("Find a Tender", async () => {
    const j = await getJSON(`https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages?updatedFrom=${from}&stages=tender&limit=100`);
    return (j.releases || []).filter(r => (r.tag || []).some(t => /^tender/.test(t))).map(r => ocdsItem(r, "Find a Tender"));
  });
  return { cf, fts };
}

/* ---------- UK: GOV.UK Find a Grant ---------- */
function walk(node, hit) {
  if (Array.isArray(node)) node.forEach(n => walk(n, hit));
  else if (node && typeof node === "object") { hit(node); Object.values(node).forEach(n => walk(n, hit)); }
}
async function findAGrant() {
  const out = [];
  for (let page = 1; page <= 6; page++) {
    const r = await fetch(`https://www.find-government-grants.service.gov.uk/grants?page=${page}`, {
      headers: { ...HEADERS, Accept: "text/html" }, signal: AbortSignal.timeout(60000)
    });
    if (!r.ok) break;
    const html = await r.text();
    const found = [];
    const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (nd) walk(JSON.parse(nd[1]), o => { if (o.grantName && (o.label || o.slug)) found.push(o); });
    for (const g of found) {
      const who = [].concat(g.grantApplicantType || []).join(", ");
      if (who && !/non[- ]?profit|charit/i.test(who)) continue;
      if (GRANT_EXCLUDE.test(`${g.grantName} ${g.grantShortDescription || ""}`)) continue;
      out.push({
        title: clean(g.grantName),
        org: clean(g.grantFunder),
        closes: g.grantApplicationCloseDate || null,
        posted: g.grantApplicationOpenDate || null,
        valueText: clean(g.grantMaximumAwardDisplay ? `Up to ${g.grantMaximumAwardDisplay}` : ""),
        url: `https://www.find-government-grants.service.gov.uk/grants/${g.label || g.slug}`,
        source: "Find a Grant", tag: "Grant",
        text: clean(g.grantShortDescription).slice(0, 300)
      });
    }
    if (!found.length) {
      // Fallback: read grant links straight from the page.
      for (const m of html.matchAll(/href="\/grants\/([a-z0-9-]+)"[^>]*>([^<]{4,200})</g)) {
        if (GRANT_EXCLUDE.test(m[2])) continue;
        out.push({ title: clean(m[2]), url: `https://www.find-government-grants.service.gov.uk/grants/${m[1]}`, source: "Find a Grant", tag: "Grant" });
      }
      if (!out.length) break;
    }
  }
  if (!out.length) throw new Error("no grants found on page (layout may have changed)");
  return out;
}
// Industries our clients work in (NAICS code prefixes). Override with the SAM_NAICS repository variable.
const DEFAULT_NAICS = ["5617", "5612", "2361", "2362", "2382", "2383", "4841", "4842", "4884", "4885", "4931", "5611", "5614", "5416", "5418", "5419", "6116", "6117", "7223", "5629"];
const NAICS = (process.env.SAM_NAICS || "").split(",").map(s => s.trim()).filter(Boolean);
const naicsOk = code => (NAICS.length ? NAICS : DEFAULT_NAICS).some(n => String(code || "").startsWith(n));
// Government grants that rarely suit charities or small organisations
const GRANT_EXCLUDE = /charging|chargepoint|woodland|forestry|tree planting|vehicle|landlord|farming|agricultur|fisheries|travel grant/i;
const VCSE = /charit|voluntary|vcse|third sector|social enterprise|community|wellbeing|well-being|support service|youth|young people|domestic abuse|homeless|advice|befriend|mental health|carers|older people|refugee|grant/i;

/* ---------- US: Grants.gov (no key needed) ---------- */
const usDate = s => { const m = String(s || "").match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[1]}-${m[2]}` : null; };
async function usGrants() {
  const body = { rows: 60, oppStatuses: "posted|forecasted", eligibilities: "12|13|25", sortBy: "openDate|desc" };
  const j = await getJSON("https://api.grants.gov/v1/api/search2", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const hits = j.data?.oppHits || [];
  if (!hits.length) throw new Error("no results returned");
  return hits.map(h => ({
    title: clean(h.title),
    org: clean(h.agency || h.agencyName || h.agencyCode),
    ref: clean(h.number),
    closes: usDate(h.closeDate),
    closesText: h.closeDate ? "" : (h.oppStatus === "forecasted" ? "Forecast" : ""),
    posted: usDate(h.openDate),
    url: `https://www.grants.gov/search-results-detail/${h.id}`,
    source: "Grants.gov"
  }));
}

/* ---------- US: SAM.gov contract opportunities (free API key) ---------- */
const mdy = d => `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
async function samGov(key) {
  const base = `https://api.sam.gov/opportunities/v2/search?api_key=${encodeURIComponent(key)}&postedFrom=${mdy(ago(7))}&postedTo=${mdy(new Date())}&limit=1000&ptype=o,k,p,r`;
  const urls = [base];
  const out = [];
  for (const u of urls) {
    const j = await getJSON(u);
    for (const o of j.opportunitiesData || []) {
      if (!naicsOk(o.naicsCode)) continue;
      const path = String(o.fullParentPathName || "").split(".").filter(Boolean);
      out.push({
        title: clean(o.title),
        org: clean(path.length > 1 ? `${path[0]} · ${path[path.length - 1]}` : path[0]),
        ref: clean(o.solicitationNumber),
        closes: o.responseDeadLine || null,
        posted: o.postedDate || null,
        tag: clean(o.typeOfSetAsideDescription || o.type),
        url: o.uiLink || `https://sam.gov/opp/${o.noticeId}/view`,
        source: "SAM.gov"
      });
    }
  }
  return out;
}

/* ---------- US: SAM.gov public data extract (no key needed) ---------- */
// SAM.gov publishes every active contract notice as a public daily CSV (listed on data.gov).
const EXTRACT = "https://sam.gov/api/prod/fileextractservices/v1/api/download/Contract%20Opportunities/datagov/ContractOpportunitiesFullCSV.csv?privacy=Public";
const samDate = s => {
  if (!s) return null;
  let v = String(s).trim().replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  const d = new Date(v);
  return isNaN(d) ? null : d.toISOString();
};
async function samExtract() {
  const r = await fetch(EXTRACT, { headers: { "User-Agent": HEADERS["User-Agent"] }, signal: AbortSignal.timeout(600000) });
  if (!r.ok || !r.body) throw new Error(`extract ${r.status}`);
  const dec = new TextDecoder("windows-1252");
  const keepTypes = /^(Solicitation|Combined Synopsis\/Solicitation|Sources Sought|Presolicitation)$/i;
  const since = Date.now() - 14 * DAY, now = Date.now();
  let head = null, row = [], field = "", inQ = false, prevQ = false;
  const out = [];
  const take = cells => {
    if (!head) { head = cells.map(c => c.replace(/^﻿/, "").trim()); return; }
    const o = {}; head.forEach((h, i) => o[h] = cells[i] ?? "");
    if (String(o.Active).toLowerCase() !== "yes" || !keepTypes.test(o.Type || "")) return;
    const posted = samDate(o.PostedDate), due = samDate(o.ResponseDeadLine);
    if (!posted || new Date(posted).getTime() < since) return;
    if (due && new Date(due).getTime() < now) return;
    if (!naicsOk(o.NaicsCode)) return;
    out.push({
      title: clean(o.Title), ref: clean(o["Sol#"]),
      org: clean([o["Department/Ind.Agency"], o["Sub-Tier"]].filter(Boolean).join(" · ")),
      closes: due, posted,
      tag: clean([o.Type, o.SetASide].filter(Boolean).join(" · ")),
      url: o.Link && /^https:\/\//.test(o.Link) ? o.Link : `https://sam.gov/opp/${o.NoticeId}/view`,
      source: "SAM.gov"
    });
  };
  // streaming CSV parser (handles quotes and line breaks inside fields)
  for await (const chunk of r.body) {
    const s = dec.decode(chunk, { stream: true });
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inQ) {
        if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field.replace(/\r$/, "")); take(row); row = []; field = ""; }
      else field += c;
    }
  }
  if (field || row.length) { row.push(field); take(row); }
  if (!out.length) throw new Error("no recent open notices found in extract");
  return out;
}

/* ---------- run ---------- */
const now = new Date().toISOString();

const { cf, fts } = await ukTenders();
const oldUk = await readOld("uk-tenders");
const ukAll = [...(cf || oldUk.items.filter(i => i.source === "Contracts Finder")), ...(fts || oldUk.items.filter(i => i.source === "Find a Tender"))];
await save("uk-tenders", { updated: (cf || fts) ? now : oldUk.updated, items: finish(ukAll) });

const oldCh = await readOld("uk-charity");
const grants = await attempt("Find a Grant", findAGrant);
const vcse = [...(cf || []), ...(fts || [])].filter(i => VCSE.test(`${i.title} ${i.text}`)).map(i => ({ ...i, tag: "Tender (VCSE-relevant)" }));
const chGrants = grants || oldCh.items.filter(i => i.source === "Find a Grant");
const chTenders = (cf || fts) ? vcse : oldCh.items.filter(i => i.source !== "Find a Grant");
await save("uk-charity", { updated: (grants || cf || fts) ? now : oldCh.updated, items: finish([...chGrants, ...chTenders]) });

const oldUsg = await readOld("us-grants");
const usg = await attempt("Grants.gov", usGrants);
await save("us-grants", usg ? { updated: now, items: finish(usg) } : oldUsg);

const oldUsc = await readOld("us-contracts");
const key = process.env.SAM_API_KEY;
let sam = key ? await attempt("SAM.gov API", () => samGov(key)) : null;
if (!sam) sam = await attempt("SAM.gov public extract", samExtract);
await save("us-contracts", sam ? { updated: now, items: finish(sam, 100) } : oldUsc);
