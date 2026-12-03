/* ===== EDIT YOUR BUSINESS DETAILS HERE ===== */
const SITE = {
  contactForm: "https://formspree.io/f/mpprawnn",                 // free Formspree link (https://formspree.io/f/xxxx) so enquiries reach your inbox — see README
  name: "S.A.G.E Consulting",
  email: "sagefreelanceconsulting@gmail.com",
  phoneUK: "+44 7456 062311",
  phoneUS: "+1 (765) 290-4778",
  phoneNG: "+234 915 842 5246",
  linkedin: "https://www.linkedin.com/in/ameerah-balogun5",
  fiverr: "https://www.fiverr.com/ameerahba",
  upwork: "https://www.upwork.com/freelancers/~016094a1c273938b0f"
};

/* ===== CLIENT REVIEWS (Google Form + Google Sheet) =====
   See README "Client reviews" for the 10-minute setup. Leave blank until then. */
const REVIEWS = {
  sheetCsv: "",   // your Google Sheet's "Publish to web" CSV link
  form: {         // your Google Form's submit link and field IDs (entry.xxxxx)
    action: "", name: "", org: "", service: "", stars: "", review: "", consent: ""
  }
};

/* ===== YOUR PRICES =====
   One line per service, three packages each: [Starter, Standard, Full].
   Write the starting price as a number, e.g. 150. Leave "" to show "Custom quote". */
const PRICES = {
  "us-contracts": { currency: "$", plans: ["150", "250", "750"] },
  "us-grants":    { currency: "$", plans: ["150", "200", "600"] },
  "uk-tenders":   { currency: "£", plans: ["120", "200", "600"] },
  "uk-charity":   { currency: "£", plans: ["120", "150", "450"] }
};
/* =========================================== */

{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => /^https:\/\//i.test(String(u || "")) ? esc(u) : "#";
  const DAY = 864e5;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FEEDS = { "us-contracts": "US contracts", "us-grants": "US grants", "uk-tenders": "UK tenders", "uk-charity": "UK grants" };

  /* header */
  const top = $(".top");
  addEventListener("scroll", () => top?.classList.toggle("scrolled", scrollY > 8), { passive: true });
  $(".menu-toggle")?.addEventListener("click", e => {
    const open = top.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", e => {
    $$("details.drop[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; });
  });

  /* contact details */
  $$("[data-email]").forEach(el => {
    const a = el.tagName === "A" ? el : el.closest("a");
    if (SITE.email) { el.textContent = SITE.email; if (a) a.href = "mailto:" + SITE.email; }
    else el.closest("[data-hide-empty]")?.remove();
  });
  $$("[data-phone]").forEach(el => {
    const n = { uk: SITE.phoneUK, us: SITE.phoneUS, ng: SITE.phoneNG }[el.dataset.phone];
    if (!n) { el.closest("[data-hide-empty]")?.remove(); return; }
    el.textContent = n;
    const a = el.tagName === "A" ? el : el.closest("a");
    if (a) a.href = "tel:" + n.replace(/[^+\d]/g, "");
  });
  $$("[data-link]").forEach(el => {
    const u = SITE[el.dataset.link];
    if (u) el.href = u; else el.closest("[data-hide-empty]")?.remove();
  });
  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  /* photos: if the picture file is missing, show initials instead */
  $$(".photo img").forEach(img => {
    const drop = () => img.remove();
    img.addEventListener("error", drop);
    if (img.complete && !img.naturalWidth) drop();
  });

  /* dates + data */
  const parse = s => { if (!s) return null; const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + "T23:59:00" : s); return isNaN(d) ? null : d; };
  const fmt = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const ago = d => {
    const h = Math.round((Date.now() - d) / 36e5);
    if (h < 1) return "just now";
    if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
    const n = Math.round(h / 24); return n + (n === 1 ? " day ago" : " days ago");
  };
  const daysLeft = d => Math.ceil((d - Date.now()) / DAY);
  const money = v => {
    if (!v || !v.amount) return "";
    try { return new Intl.NumberFormat("en-GB", { style: "currency", currency: v.currency || "GBP", maximumFractionDigits: 0 }).format(v.amount); }
    catch { return esc(v.amount); }
  };
  const cache = {};
  const getData = name => cache[name] ||= fetch(`data/${name}.json`, { cache: "no-store" })
    .then(r => r.json())
    .then(d => {
      const now = Date.now();
      const items = (d.items || []).filter(i => { const c = parse(i.closes); return !c || c >= now - DAY; })
        .sort((a, b) => String(b.posted || "").localeCompare(String(a.posted || "")));
      return { ...d, items };
    })
    .catch(() => ({ items: [], failed: true }));

  function closesChip(i) {
    const c = parse(i.closes);
    if (!c) return i.closesText ? `<span class="chip">${esc(i.closesText)}</span>` : "";
    const left = daysLeft(c);
    const tail = left >= 0 && left <= 30 ? ` · ${left <= 0 ? "today" : left + (left === 1 ? " day" : " days")} left` : "";
    return `<span class="chip${left <= 7 ? " urgent" : ""}">Closes ${esc(fmt(c))}${tail}</span>`;
  }
  function itemHTML(i) {
    const p = parse(i.posted);
    const val = i.valueText ? esc(i.valueText) : money(i.value);
    return `<li><div class="main">
      <a class="t" href="${safeUrl(i.url)}" target="_blank" rel="noopener">${esc(i.title)}</a>
      <div class="meta">${i.org ? `<span>${esc(i.org)}</span>` : ""}${val ? `<span class="nowrap">${val}</span>` : ""}${i.ref ? `<span class="nowrap">${esc(i.ref)}</span>` : ""}${p ? `<span class="nowrap">Posted ${esc(fmt(p))}</span>` : ""}</div>
      <div class="meta">${closesChip(i)}${i.tag ? `<span class="chip">${esc(i.tag)}</span>` : ""}<span class="chip src">${esc(i.source || "")}</span></div>
    </div><a class="go" href="${safeUrl(i.url)}" target="_blank" rel="noopener" aria-label="Open notice">→</a></li>`;
  }

  async function loadFeed(el) {
    const list = $(".feed-list", el);
    const stamp = $("[data-updated]", el);
    const limit = +el.dataset.limit || 0;
    const data = await getData(el.dataset.feed);
    if (stamp && data.updated) { const u = parse(data.updated); if (u) stamp.textContent = "Updated " + ago(u); }
    const items = data.items;
    if (!items.length) {
      list.innerHTML = `<p class="empty">${esc(data.failed ? "Listings could not load just now. Use the official search links below." : (data.message || "No new listings in the last few days. Check back tomorrow."))}</p>`;
      return;
    }
    const q = $("input[type=search]", el), sort = $("select[data-sort]", el), more = $(".more-btn", el), count = $("[data-count]", el);
    let shown = limit || 10;
    const draw = () => {
      const term = (q?.value || "").trim().toLowerCase();
      let rows = items.filter(i => !term || [i.title, i.org, i.tag, i.text].join(" ").toLowerCase().includes(term));
      if (sort?.value === "closing") rows = [...rows].sort((a, b) => (parse(a.closes) || 9e15) - (parse(b.closes) || 9e15));
      const total = rows.length;
      list.innerHTML = rows.length ? rows.slice(0, shown).map(itemHTML).join("") : `<p class="empty">Nothing matches “${esc(term)}”. Try a broader word.</p>`;
      if (more) more.hidden = limit > 0 || total <= shown;
      if (count) count.textContent = `${total} open`;
    };
    q?.addEventListener("input", () => { shown = 10; draw(); });
    sort?.addEventListener("change", draw);
    more?.addEventListener("click", () => { shown += 10; draw(); });
    draw();
  }
  $$("[data-feed]").forEach(loadFeed);

  /* counts in tabs and stats */
  $$("[data-count-of]").forEach(async el => {
    const names = el.dataset.countOf.split(",");
    const all = await Promise.all(names.map(getData));
    const n = all.reduce((s, d) => s + d.items.length, 0);
    countUp(el, n);
  });
  function countUp(el, n) {
    if (reduce || n < 5) { el.textContent = n; return; }
    const t0 = performance.now();
    const tick = t => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(n * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  $$("[data-latest-update]").forEach(async el => {
    const all = await Promise.all(Object.keys(FEEDS).map(getData));
    const ds = all.map(d => parse(d.updated)).filter(Boolean).sort((a, b) => b - a);
    if (ds[0]) el.textContent = ago(ds[0]);
  });

  /* 3D animated logo */
  $$("[data-logo3d]").forEach(host => {
    const DEPTH = 22, STEP = 1.5, dark = host.hasAttribute("data-dark"), front = dark ? "#3E6B52" : "#2F5642", back = dark ? "#0B1A12" : "#16301F";
    const mix = t => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(front), B = p(back); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
    const letter = c => {
      let layers = "";
      for (let k = DEPTH; k >= 1; k--) layers += `<span class="d" style="--c:${mix(k / DEPTH)};transform:translateZ(${-k * STEP}px)">${c}</span>`;
      return `<span class="L">${layers}<span class="face">${c}<span class="ov tone">${c}</span><span class="ov gloss">${c}</span><span class="ov rim">${c}</span><span class="ov shine">${c}</span></span></span>`;
    };
    const word = `${letter("S")}<span class="dot"></span>${letter("A")}<span class="dot"></span>${letter("G")}<span class="dot"></span>${letter("E")}`;
    host.innerHTML = `<div class="scene" aria-hidden="true"><div class="word">${word}</div><div class="word refl">${word}</div><div class="contact"></div></div><div class="sub" aria-hidden="true"><b>Consulting</b></div>`;
    host.classList.add("play");
  });

  /* hero rotator */
  const rot = $("[data-rotator]");
  if (rot) (async () => {
    const sets = await Promise.all(Object.keys(FEEDS).map(async k => (await getData(k)).items.slice(0, 3).map(i => ({ ...i, market: FEEDS[k] }))));
    const picks = [];
    for (let r = 0; r < 3; r++) sets.forEach(s => s[r] && picks.push(s[r]));
    if (!picks.length) return;
    rot.innerHTML = picks.map((i, n) => {
      const c = parse(i.closes); const left = c ? daysLeft(c) : null;
      return `<article class="op" aria-hidden="${n ? "true" : "false"}">
        <div class="row"><span class="chip flag">${esc(i.market)}</span>${closesChip(i)}</div>
        <h4>${esc(i.title)}</h4>
        <div class="org">${esc(i.org || i.source || "")}</div>
        <div class="count">${left !== null && left >= 0 ? `<b>${left}</b><span class="small">day${left === 1 ? "" : "s"} to respond</span>` : `<span class="small">Source: ${esc(i.source)}</span>`}
        <a href="${safeUrl(i.url)}" target="_blank" rel="noopener" tabindex="${n ? -1 : 0}">View notice →</a></div>
      </article>`;
    }).join("");
    const cards = $$(".op", rot);
    const dots = $(".dots");
    if (dots) dots.innerHTML = cards.map((_, n) => `<button type="button" aria-label="Show opportunity ${n + 1}"></button>`).join("");
    let cur = 0, timer;
    const show = k => {
      cur = (k + cards.length) % cards.length;
      cards.forEach((c, n) => {
        const d = (n - cur + cards.length) % cards.length;
        const vis = d < 3;
        c.style.transform = vis ? `translateY(${d * 16}px) scale(${1 - d * 0.05})` : "translateY(40px) scale(.85)";
        c.style.opacity = vis ? String(1 - d * 0.3) : "0";
        c.style.zIndex = String(10 - d);
        c.setAttribute("aria-hidden", d ? "true" : "false");
        $("a", c).tabIndex = d ? -1 : 0;
      });
      $$("button", dots).forEach((b, n) => b.classList.toggle("on", n === cur));
    };
    const play = () => { if (!reduce) { clearInterval(timer); timer = setInterval(() => show(cur + 1), 4500); } };
    $$("button", dots).forEach((b, n) => b.addEventListener("click", () => { show(n); play(); }));
    rot.addEventListener("mouseenter", () => clearInterval(timer));
    rot.addEventListener("mouseleave", play);
    show(0); play();
  })();

  /* generic tabs (picker, board, service tabs) */
  $$("[role=tablist]").forEach(list => {
    const tabs = $$("[role=tab]", list);
    const select = t => {
      tabs.forEach(x => {
        const on = x === t;
        x.setAttribute("aria-selected", on);
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute("aria-controls"));
        if (p) { p.hidden = !on; if (on) { p.classList.remove("fade"); void p.offsetWidth; p.classList.add("fade"); } }
      });
    };
    tabs.forEach((t, n) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", e => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); const nt = tabs[(n + k + tabs.length) % tabs.length]; nt.focus(); select(nt); }
      });
    });
  });

  /* stepper */
  const stepper = $(".stepper");
  if (stepper) {
    const steps = $$(".step", stepper), bar = $(".bar", stepper), det = $(".step-detail");
    let i = 0, timer;
    const show = k => {
      i = k;
      steps.forEach((s, n) => { s.setAttribute("aria-selected", n === k); s.classList.toggle("done", n < k); });
      bar.style.width = `${(k / (steps.length - 1)) * 76}%`;
      const s = steps[k];
      det.innerHTML = `<div class="ico">${s.dataset.icon}</div><div><h3 style="margin:0 0 4px">${esc(s.dataset.title)}</h3><p>${esc(s.dataset.text)}</p></div>`;
      det.classList.remove("fade"); void det.offsetWidth; det.classList.add("fade");
    };
    steps.forEach((s, n) => s.addEventListener("click", () => { clearInterval(timer); show(n); }));
    show(0);
    if (!reduce) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !timer) timer = setInterval(() => show((i + 1) % steps.length), 3800);
        if (!e.isIntersecting) { clearInterval(timer); timer = null; }
      }));
      io.observe(stepper);
    }
  }

  /* bid readiness checker */
  const chk = $(".checker");
  if (chk) {
    const boxes = $$("input[type=checkbox]", chk), arc = $(".arc", chk), score = $(".score", chk), verdict = $(".verdict", chk), advice = $(".advice", chk);
    const LEN = 283;
    const upd = () => {
      const total = boxes.reduce((s, b) => s + +b.dataset.w, 0);
      const got = boxes.reduce((s, b) => s + (b.checked ? +b.dataset.w : 0), 0);
      const pct = Math.round((got / total) * 100);
      arc.style.strokeDashoffset = LEN - (LEN * pct) / 100;
      arc.style.stroke = pct >= 70 ? "#3E6B52" : pct >= 40 ? "#B8873B" : "#d9c79f";
      score.textContent = pct + "%";
      const [v, a] = pct >= 70
        ? ["Strong fit: worth bidding", "You meet the essentials. Send us the notice and we'll help you build a winning response."]
        : pct >= 40
          ? ["Possible fit: check the gaps", "There are gaps to close first. We can review the notice and tell you if it's worth the effort."]
          : ["Not ready yet", "Bidding now may waste time. Let's find opportunities that fit you better."];
      verdict.textContent = v; advice.textContent = a;
    };
    boxes.forEach(b => b.addEventListener("change", upd));
    upd();
  }

  /* SAGE letters */
  $$(".letter").forEach(b => b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    $$(".letter").forEach(x => x.setAttribute("aria-pressed", "false"));
    b.setAttribute("aria-pressed", on);
  }));

  /* bio dialog */
  $$("[data-open]").forEach(b => b.addEventListener("click", () => {
    const d = document.getElementById(b.dataset.open);
    if (d?.showModal) d.showModal(); else d?.setAttribute("open", "");
  }));
  $$("dialog").forEach(d => {
    $(".close", d)?.addEventListener("click", () => d.close());
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
  });

  /* scroll reveal */
  if ("IntersectionObserver" in window && !reduce) {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } }), { rootMargin: "0px 0px -60px 0px" });
    $$(".rv").forEach(el => ro.observe(el));
  } else $$(".rv").forEach(el => el.classList.add("in"));

  /* prices */
  $$("[data-price]").forEach(el => {
    const [k, n] = el.dataset.price.split(":");
    const p = PRICES[k], v = p && p.plans[+n];
    if (v) el.innerHTML = `<small>from</small>${esc(p.currency)}${esc(Number(v).toLocaleString("en-GB"))}`;
    else el.remove();
  });

  /* ===== reviews: load from data/reviews.json + your Google Sheet (approved rows only) ===== */
  const parseCSV = text => {
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  };
  let reviewsPromise;
  const getReviews = () => reviewsPromise ||= (async () => {
    let list = [];
    try { const j = await (await fetch("data/reviews.json", { cache: "no-store" })).json(); if (Array.isArray(j)) list = j; } catch {}
    if (REVIEWS.sheetCsv) {
      try {
        const rows = parseCSV(await (await fetch(REVIEWS.sheetCsv, { cache: "no-store" })).text());
        const head = (rows.shift() || []).map(h => h.toLowerCase());
        const col = re => head.findIndex(h => re.test(h));
        const ci = { name: col(/name/), org: col(/organi[sz]ation|role/), service: col(/service/), stars: col(/rating|star/), text: col(/review|feedback|comment/), ok: col(/approv|publish/), date: col(/timestamp|date/) };
        rows.forEach(r => {
          if (ci.ok < 0 || !/^(y|yes|true|approved|1)$/i.test((r[ci.ok] || "").trim())) return;
          list.push({ name: r[ci.name], org: r[ci.org], service: r[ci.service], stars: parseInt(r[ci.stars]) || 5, text: r[ci.text], date: r[ci.date] });
        });
      } catch {}
    }
    return list.filter(r => r && r.text && r.name);
  })();
  const starStr = n => "★".repeat(n) + "☆".repeat(5 - n);
  const reviewCard = r => {
    const n = Math.max(1, Math.min(5, Math.round(+r.stars || 5)));
    const init = String(r.name || "?").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
    return `<article class="review"><div class="stars" aria-label="${n} out of 5 stars">${starStr(n)}</div><q>${esc(r.text)}</q><div class="who"><span class="av">${esc(init)}</span><span><b>${esc(r.name)}</b><span>${esc([r.role, r.org].filter(Boolean).join(", "))}${r.service ? " · " + esc(r.service) : ""}</span></span></div></article>`;
  };
  const inviteCard = (small, has) => `<article class="review empty"><div class="stars" aria-hidden="true">☆☆☆☆☆</div><h3 style="margin:0">${has ? "Worked with us? Add your review" : small ? "Worked with us on this?" : "Be the first to review us"}</h3><p class="small" style="margin:0">Your review helps other organisations choose with confidence. It takes two minutes.</p><a class="btn gold" href="clients.html#review">Write a review</a></article>`;
  $$("[data-reviews]").forEach(async box => {
    const limit = +box.dataset.reviews || 99, svc = box.dataset.service || "";
    let list = await getReviews();
    if (svc) {
      list = list.filter(r => (r.service || "").toLowerCase() === svc.toLowerCase());
      if (!list.length) { box.closest("section")?.remove(); return; }
    }
    const summary = $(".review-summary", box.parentElement);
    if (summary) {
      if (list.length) {
        const avg = list.reduce((s, r) => s + Math.min(5, Math.max(1, +r.stars || 5)), 0) / list.length;
        const dist = [5, 4, 3, 2, 1].map(s => [s, list.filter(r => Math.round(+r.stars || 5) === s).length]);
        summary.innerHTML = `<div class="rs-score"><b>${avg.toFixed(1)}</b><span class="stars">${starStr(Math.round(avg))}</span><span class="small">${list.length} review${list.length === 1 ? "" : "s"}</span></div><div class="rs-bars">${dist.map(([s, c]) => `<div class="rs-row"><span>${s}★</span><i><em style="width:${(c / list.length) * 100}%"></em></i><span>${c}</span></div>`).join("")}</div>`;
        summary.hidden = false;
      } else summary.hidden = true;
    }
    const filters = $(".review-filters", box.parentElement);
    const draw = f => { const rows = f ? list.filter(r => r.service === f) : list; box.innerHTML = rows.slice(0, limit).map(reviewCard).join("") + (rows.length < limit ? inviteCard(!!svc, rows.length > 0) : ""); };
    if (filters && list.length) {
      const svcs = [...new Set(list.map(r => r.service).filter(Boolean))];
      filters.innerHTML = ["All", ...svcs].map((s, i) => `<button class="tab" type="button" aria-pressed="${i === 0}">${esc(s)}</button>`).join("");
      $$("button", filters).forEach((b, i) => b.addEventListener("click", () => { $$("button", filters).forEach(x => x.setAttribute("aria-pressed", x === b)); draw(i ? svcs[i - 1] : ""); }));
      filters.hidden = false;
    }
    draw("");
  });

  /* review form */
  const rform = $("form.review-form");
  rform?.addEventListener("submit", async e => {
    e.preventDefault();
    const out = $(".form-msg", rform.parentElement);
    const f = new FormData(rform);
    const say = h => { out.innerHTML = h; out.classList.add("show"); };
    if (!f.get("stars")) return say("Please choose a star rating.");
    const F = REVIEWS.form;
    if (F.action) {
      const body = new URLSearchParams();
      [["name", "name"], ["org", "org"], ["service", "service"], ["stars", "stars"], ["review", "review"]].forEach(([k, v]) => F[k] && body.append(F[k], f.get(v) || ""));
      if (F.consent) body.append(F.consent, "Yes");
      try { await fetch(F.action, { method: "POST", mode: "no-cors", body }); rform.reset(); return say("Thank you! Your review has been received. It will appear on our website once it's been checked."); } catch {}
    }
    const text = `Review for S.A.G.E Consulting\n\nName: ${f.get("name")}\nRole/organisation: ${f.get("org") || ""}\nService: ${f.get("service")}\nRating: ${f.get("stars")}/5\n\n${f.get("review")}`;
    if (SITE.email) {
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("Client review")}&body=${encodeURIComponent(text)}`;
      say("Thank you! Your email app should open with your review ready to send.");
    } else say(`Thank you! Please send your review to us on <a href="${esc(SITE.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>.`);
  });

  /* contact form */
  const pre = new URLSearchParams(location.search).get("service") || location.hash.slice(1);
  if (pre) $$(".pills input").forEach(i => { if (i.dataset.key === pre) i.checked = true; });
  const form = $("form.contact");
  form?.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(form);
    const body = ["Name: " + f.get("name"), "Email: " + f.get("email"), "Organisation: " + (f.get("org") || ""),
      "Service: " + (f.get("service") || "Not sure"), "Deadline: " + (f.get("deadline") || "not set"), "", f.get("message")].join("\n");
    const out = $(".form-msg");
    if (SITE.contactForm) {
      f.append("_subject", "New website enquiry: " + (f.get("service") || "General"));
      fetch(SITE.contactForm, { method: "POST", body: f, headers: { Accept: "application/json" } })
        .then(r => { if (!r.ok) throw 0; form.reset(); out.innerHTML = "Thank you! Your enquiry has been sent. We'll reply within one working day."; out.classList.add("show"); })
        .catch(() => { out.innerHTML = `Sorry, that didn't send. Please email <b>${esc(SITE.email)}</b> or call us instead.`; out.classList.add("show"); });
      return;
    }
    if (SITE.email) {
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent("Enquiry: " + (f.get("service") || "General"))}&body=${encodeURIComponent(body)}`;
      out.innerHTML = `Your email app should open with your message ready. If it doesn't, email <b>${esc(SITE.email)}</b>.`;
    } else {
      out.innerHTML = `Thank you! Please call us on <b>${esc(SITE.phoneUK)}</b> (UK) or <b>${esc(SITE.phoneUS)}</b> (US), or message us on <a href="${esc(SITE.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>.`;
    }
    out.classList.add("show");
  });
}
