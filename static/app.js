// Page behaviour. Everything about your statement stays in the variables below, in this tab's memory.
const $ = (id) => document.getElementById(id);
const { el, paintIcons, rupees, whole, day, count, columns, bars, donut } = LL.ui;
LL.fflate = window.fflate;

const GEMINI = document.body.dataset.gemini === "1";
const CATEGORIES = [...Object.keys(LL.WORDS), "Other"].sort();
const NEEDS_DATA = ["dashboard", "subscriptions", "spending", "savings"];
let transactions = null, result = null, isSample = false, filter = "all", busy = false;
const corrections = new Map(), statuses = new Map(), selected = new Set(), pastScans = new Map();

/* ---------- pages ---------- */
function route() {
  let page = location.hash.slice(1) || "home";
  if (!document.querySelector(`[data-view="${page}"]`)) page = "home";
  const view = NEEDS_DATA.includes(page) && !result ? "empty" : page;
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.dataset.view !== view));
  document.querySelectorAll("#menu a").forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + page));
  $("demo").hidden = !(result && isSample && NEEDS_DATA.includes(view));
  $("menu").classList.remove("open");
  $("burger").setAttribute("aria-expanded", "false");
  $("tooltip").hidden = true;
  if (result) draw(); // charts and counters animate when their page opens
  scrollTo(0, 0);
}
const go = (page) => (location.hash === "#" + page ? route() : (location.hash = page));

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout($("toast").timer);
  $("toast").timer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}

/* ---------- loading a statement ---------- */
function forgetStatement() {
  transactions = result = null;
  isSample = false;
  filter = "all";
  statuses.clear();
  selected.clear();
  ["question", "file"].forEach((id) => ($(id).value = ""));
  ["answer", "tips"].forEach((id) => { if ($(id)) { $(id).textContent = ""; $(id).hidden = true; } });
  ["subs", "calc", "recent", "timeline", "unusual", "charges", "doubles", "merchants", "past", "cats", "donut", "chart-months", "chart-subs", "letter", "summary"]
    .forEach((id) => $(id).replaceChildren());
  ["s-spend", "s-active", "s-saving", "s-subs", "saving", "saving-month"].forEach((id) => ($(id).value = 0));
}

// Let the browser draw the progress message before the next step of work.
const stage = (text) => new Promise((done) => { $("stage").textContent = text; setTimeout(done, 120); });

async function load(name, size, getBytes, sample) {
  if (busy) return;
  busy = true;
  $("error").textContent = "";
  try {
    LL.checkFile(name, size); // refuse wrong types and big files before reading them
    $("progress").hidden = false;
    await stage("Reading the file on your device…");
    const bytes = new Uint8Array(await getBytes());
    forgetStatement();
    transactions = /\.pdf$/i.test(name) ? await LL.readPdf(bytes, askPassword) : LL.readStatement(name, bytes);
    await stage(`Analysing ${transactions.length} payments…`);
    isSample = sample;
    analyse();
    go("dashboard");
    toast(sample ? "Demo loaded. All of it is fictional."
      : /\.pdf$/i.test(name) ? "PDF read. Compare a few entries and the total with your statement." : "Statement analysed on your device.");
  } catch (error) {
    forgetStatement();
    // Only our own plain messages are shown; nothing is logged or reported anywhere.
    $("error").textContent = error && error.constructor === Error ? error.message : "That file could not be read.";
    go("home");
  } finally {
    busy = false;
    $("progress").hidden = true;
  }
}
// The PDF password is handed straight to the PDF reader and then erased from the box.
function askPassword(wrong) {
  const box = $("locked"), input = $("pdf-password");
  $("wrong").textContent = wrong ? "That password did not work. Try again." : "";
  box.showModal();
  input.focus();
  return new Promise((resolve) => {
    const finish = (value) => { input.value = ""; box.onclose = null; if (box.open) box.close(); resolve(value); };
    $("pdf-open").onclick = () => finish(input.value);
    $("pdf-cancel").onclick = () => finish(null);
    input.onkeydown = (e) => { if (e.key === "Enter") finish(input.value); };
    box.onclose = () => finish(null);
  });
}
const openFile = (file) => load(file.name, file.size, () => file.arrayBuffer(), false);

function analyse() {
  result = LL.analyse(transactions, corrections);
  result.recurring = result.subscriptions.concat(result.regular).sort((a, b) => b.yearly - a.yearly);
  if (!isSample) pastScans.set(`${result.from}|${result.to}|${result.spent}`,
    { first: result.from, last: result.to, spent: result.spent, charges: result.charges_total,
      subscriptions: result.subscriptions.reduce((s, x) => s + x.yearly, 0) });
}

/* ---------- drawing ---------- */
const statusOf = (s) => (statuses.has(s.merchant) ? { key: statuses.get(s.merchant), why: "You chose this." } : LL.statusOf(s, result.to));
const isActive = (s) => LL.statusOf(s, result.to).why.indexOf("No recent payment") !== 0;
const monthName = (m) => new Date(m + "-01T00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });

function row(title, detail, money) {
  const li = el("li"), info = el("div", undefined, "info");
  info.append(el("b", title), el("small", detail));
  li.append(el("span", title.slice(0, 1).toUpperCase(), "avatar"), info, el("span", money, "money"));
  return li;
}
function fill(id, rows, empty) {
  $(id).replaceChildren(...(rows.length ? rows : [el("li", empty, "none")]));
}
const chosen = () => result.recurring.filter((s) => selected.has(s.merchant) && statusOf(s).key !== "essential");

function drawSavings() {
  const picks = chosen(), yearly = picks.reduce((sum, s) => sum + s.yearly, 0);
  const active = result.recurring.filter(isActive);
  count($("saving"), yearly, whole);
  count($("saving-month"), yearly / 12, whole);
  $("saving-count").textContent = `${picks.length} payment${picks.length === 1 ? "" : "s"}`;
  $("recurring-total").textContent = whole(active.reduce((sum, s) => sum + s.yearly, 0) / 12);
  count($("s-saving"), yearly / 12, whole);
  $("s-saving-note").textContent = picks.length ? `From ${picks.length} you ticked` : "Tick payments in Savings";
}

function draw() {
  const r = result, active = r.recurring.filter(isActive);
  const days = (Date.parse(r.to) - Date.parse(r.from)) / 864e5 + 1, span = Math.max(1, days / 30.44);
  $("summary").textContent = `${r.count} payments, ${day(r.from)} to ${day(r.to)}`;
  count($("s-spend"), r.spent / span, whole);
  $("s-spend-note").textContent = `Average over ${span.toFixed(1)} months`;
  count($("s-active"), active.length, (n) => Math.round(n));
  $("s-active-note").textContent = `${whole(active.reduce((s, x) => s + x.yearly, 0) / 12)} a month`;
  count($("s-subs"), r.subscriptions.length, (n) => Math.round(n));
  $("s-subs-note").textContent = `${whole(r.subscriptions.reduce((s, x) => s + x.yearly, 0))} a year`;

  columns($("chart-months"), r.months.map(([m, v]) => [monthName(m), v]));
  bars($("chart-subs"), r.subscriptions.slice(0, 6).map((s) => [s.merchant, s.yearly / 12]), "No subscriptions found.");
  donut($("donut"), r.categories);
  bars($("cats"), r.categories, "");
  fill("timeline", r.upcoming.map((u) => {
    const li = el("li"), info = el("div");
    info.append(el("b", u.merchant), el("small", "Around " + day(u.date)));
    li.append(info, el("span", rupees(u.amount), "money"));
    return li;
  }), "No repeating payments are due.");
  fill("recent", transactions.slice(-8).reverse().map((t) => row(t.merchant, `${day(t.date)}, ${t.category}`, rupees(t.amount))), "");

  drawSubscriptions();
  fill("unusual", r.unusual.map((u) => row(u.merchant, `${day(u.date)}. ${u.times} times your usual ${u.category} payment`, rupees(u.amount))), "Nothing unusual found.");
  $("charges-total").textContent = r.charges.length ? rupees(r.charges_total) : "";
  fill("charges", r.charges.map((c) => row(c.text, day(c.date), rupees(c.amount))), "No bank charges found.");
  fill("doubles", r.doubles.map((d) => row(d.merchant, `Paid twice on ${day(d.date)}. Check this.`, rupees(d.amount))), "None found.");
  $("letter-box").hidden = !r.letter;
  $("letter").textContent = r.letter;
  drawMerchants();

  fill("calc", r.recurring.filter((s) => statusOf(s).key !== "essential").map((s) => {
    const li = el("li"), label = el("label"), box = el("input"), info = el("div", undefined, "info"), how = el("span", "How to stop: " + s.how, "how");
    box.type = "checkbox";
    box.checked = selected.has(s.merchant);
    li.classList.toggle("on", box.checked);
    box.onchange = () => {
      selected[box.checked ? "add" : "delete"](s.merchant);
      li.classList.toggle("on", box.checked);
      drawSavings();
    };
    info.append(el("b", s.merchant), el("small", `${rupees(s.amount)} ${s.cycle}. ${LL.STATUS[statusOf(s).key]}`), how);
    label.append(box, info, el("span", rupees(s.yearly) + " a year", "money"));
    li.append(label);
    return li;
  }), "No repeating payments to choose from.");

  const past = [...pastScans.values()].reverse().slice(0, 12);
  $("past-box").hidden = !past.length;
  fill("past", past.map((p) => row(`${day(p.first)} to ${day(p.last)}`, `Spent ${rupees(p.spent)}, charges ${rupees(p.charges)}, subscriptions ${rupees(p.subscriptions)} a year`, "")), "");
  drawSavings();
}

function drawSubscriptions() {
  const tally = (key) => result.recurring.filter((s) => statusOf(s).key === key).length;
  $("filters").replaceChildren(...[["all", "All", result.recurring.length], ...Object.entries(LL.STATUS).map(([k, v]) => [k, v, tally(k)])].map(([key, label, n]) => {
    const button = el("button", `${label} (${n})`);
    button.type = "button";
    button.setAttribute("aria-pressed", String(filter === key));
    button.onclick = () => { filter = key; drawSubscriptions(); };
    return button;
  }));
  const shown = result.recurring.filter((s) => filter === "all" || statusOf(s).key === filter);
  $("subs").replaceChildren(...(shown.length ? shown.map((s) => {
    const card = el("article", undefined, "card sub"), top = el("div", undefined, "top"), name = el("h2", s.merchant), status = statusOf(s);
    const facts = el("dl"), pick = el("select");
    const fact = (term, value) => { const box = el("div"); box.append(el("dt", term), el("dd", value)); facts.append(box); };
    top.append(el("span", s.merchant.slice(0, 1).toUpperCase(), "avatar"), name);
    if (s.was) top.append(el("span", `Up from ${rupees(s.was)}`, "tag"));
    fact("Payment", rupees(s.amount));
    fact("Frequency", s.cycle[0].toUpperCase() + s.cycle.slice(1));
    fact("Last detected", day(s.last));
    fact("Estimated yearly", rupees(s.yearly));
    pick.className = "status " + status.key;
    pick.setAttribute("aria-label", "Status of " + s.merchant);
    Object.entries(LL.STATUS).forEach(([k, v]) => pick.append(new Option(v, k, false, k === status.key)));
    pick.onchange = () => {
      statuses.set(s.merchant, pick.value);
      if (pick.value === "essential") selected.delete(s.merchant);
      draw();
      toast("Status updated for this session.");
    };
    card.append(top, facts, pick, el("small", `${status.why} Seen ${s.times} times, ${s.category}.`));
    return card;
  }) : [el("p", "Nothing here.", "muted")]));
}

function drawMerchants() {
  $("merchants").replaceChildren(...result.merchants.map(([merchant, category, spent]) => {
    const li = row(merchant, rupees(spent), ""), select = el("select");
    select.setAttribute("aria-label", "Category for " + merchant);
    CATEGORIES.forEach((c) => select.append(new Option(c, c, false, c === category)));
    select.onchange = () => {
      corrections.set(merchant, select.value);
      analyse();
      draw();
      toast("Category updated for this session.");
    };
    li.lastChild.replaceWith(select);
    return li;
  }));
}

/* ---------- questions and optional tips ---------- */
function reply(id, text) {
  $(id).hidden = false;
  $(id).textContent = text;
}
$("ask").onsubmit = (e) => {
  e.preventDefault();
  const question = $("question").value.trim();
  if (question && transactions) reply("answer", LL.answer(question, transactions));
};
document.querySelectorAll("#examples button").forEach((b) => (b.onclick = () => { $("question").value = b.textContent; $("ask").requestSubmit(); }));

// The one optional network call. Only numbers go, and only after you agree.
if ($("coach")) {
  let body = "";
  $("coach").onclick = () => {
    body = JSON.stringify(LL.tipsSummary(result), null, 1);
    $("payload").textContent = body;
    $("consent").showModal();
  };
  $("yes").onclick = async () => {
    $("consent").close();
    reply("tips", "Thinking…");
    try {
      const response = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json", "X-LeakLens": "1" }, body });
      const json = await response.json();
      reply("tips", json.answer || json.error);
    } catch { reply("tips", "Gemini did not answer. The rest of your report still works."); }
  };
}
$("no").onclick = () => $("consent").close();

/* ---------- buttons ---------- */
$("browse").onclick = () => $("file").click();
$("file").onchange = (e) => { const file = e.target.files[0]; e.target.value = ""; if (file) openFile(file); };
["dragover", "dragleave", "drop"].forEach((type) => $("drop").addEventListener(type, (e) => {
  e.preventDefault();
  $("drop").classList.toggle("over", type === "dragover");
  if (type === "drop" && e.dataTransfer.files[0]) openFile(e.dataTransfer.files[0]);
}));
// A file dropped outside the box must not make the browser open it as a page.
["dragover", "drop"].forEach((type) => window.addEventListener(type, (e) => e.preventDefault()));
$("sample").onclick = () => {
  const bytes = new TextEncoder().encode(LL.SAMPLE);
  load("sample_statement.csv", bytes.length, () => bytes, true);
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("letter").textContent); toast("Copied"); }
  catch { toast("Copy is blocked. Select the text instead."); }
};
$("again").onclick = () => { forgetStatement(); go("home"); };
$("burger").onclick = () => $("burger").setAttribute("aria-expanded", String($("menu").classList.toggle("open")));
document.querySelector(".skip").onclick = (e) => { e.preventDefault(); $("main").setAttribute("tabindex", "-1"); $("main").focus(); };

// Clear All: empty every variable, then reload so the page's memory is thrown away.
$("clear").onclick = $("clear2").onclick = () => {
  forgetStatement();
  corrections.clear();
  pastScans.clear();
  history.replaceState(null, "", "#cleared");
  location.reload();
};
// The browser's Back button must not bring an old report back to life.
window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
window.addEventListener("hashchange", route);

/* ---------- privacy proof ---------- */
let requests = 0;
window.addEventListener("load", () => new PerformanceObserver((list) => {
  requests += list.getEntries().filter((x) => ["fetch", "xmlhttprequest", "beacon"].includes(x.initiatorType)).length;
  $("requests").textContent = requests;
}).observe({ type: "resource" }));
$("probe").onclick = async () => {
  try { await fetch("https://example.com/", { mode: "no-cors" }); $("probe-result").textContent = "Not blocked. Do not use this copy."; }
  catch { $("probe-result").textContent = "Blocked. The request could not be sent."; }
};

/* ---------- start ---------- */
paintIcons();
if (location.hash === "#cleared") { history.replaceState(null, "", location.pathname); toast("All statement data cleared."); }
route();
// Build the AI models while the page is idle, so the first file opens quickly.
setTimeout(() => { LL.categoryOf("warm up"); LL.intentOf("warm up"); }, 200);
