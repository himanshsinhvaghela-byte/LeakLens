// Analysis tests (needs Node.js 18+):  node --test tests/engine.test.js
const test = require("node:test"), assert = require("node:assert");
const load = (f) => require("../static/" + f);
globalThis.LL = {};
LL.fflate = load("vendor/fflate.js");
["words.js", "sample.js", "reader.js", "models.js", "analyzer.js"].forEach(load);

const bytes = (s) => new TextEncoder().encode(s);
const csv = (s) => LL.readStatement("a.csv", bytes(s));
const sample = () => csv(LL.SAMPLE);
const report = () => LL.analyse(sample());

test("subscriptions, price rise, rent", () => {
  const r = report(), subs = Object.fromEntries(r.subscriptions.map((s) => [s.merchant, s]));
  assert.deepStrictEqual(Object.keys(subs).sort(), ["Adobe", "Cult Fit", "Google One Storage", "Netflix", "Spotify"]);
  assert.strictEqual(subs.Netflix.was, 199);
  assert.strictEqual(subs.Netflix.yearly, 249 * 12);
  assert.ok(r.regular.some((x) => x.merchant === "House Rent"));
});
test("charges, double payment, upcoming", () => {
  const r = report();
  assert.ok(Math.abs(r.charges_total - 979.4) < 0.001);
  assert.deepStrictEqual(r.doubles.map((d) => [d.merchant, d.amount]), [["Myntra", 1899]]);
  assert.ok(r.upcoming.some((u) => u.merchant === "Netflix" && u.date === "2027-01-07"));
});
test("new spellings", () => {
  assert.deepStrictEqual(["SWIGGY INSTAMART", "NETFLIXCOM", "UBER INDIA", "APOLLO PHARMACY HYD"].map(LL.categoryOf),
    ["Food", "Entertainment", "Transport", "Health & fitness"]);
});
test("questions", () => {
  const t = sample();
  LL.analyse(t);
  assert.match(LL.answer("how much did the bank charge me", t), /979.40/);
  assert.match(LL.answer("What was my biggest payment?", t), /House Rent/);
  assert.match(LL.answer("hello", t), /^I can answer/);
});
test("long numbers are hidden and totals carry no names", () => {
  const t = csv("Date,Description,Debit\n01-01-2027,NEFT TO RAVI 123456789012,500\n");
  assert.strictEqual(t[0].text, "NEFT TO RAVI XXXX9012");
  const sent = JSON.stringify(LL.tipsSummary(LL.analyse(t)));
  assert.ok(!/ravi|9012|neft/i.test(sent), sent);
});
test("bad files are refused", () => {
  assert.throws(() => LL.checkFile("a.docx", 10), /csv/);
  assert.throws(() => LL.checkFile("a.pdf", 11 * 1024 * 1024), /10 MB/);
  assert.throws(() => LL.checkFile("a.csv", 3 * 1024 * 1024), /2 MB/);
  assert.throws(() => LL.checkFile("a.csv", 0), /empty/);
  assert.throws(() => LL.readStatement("a.xlsx", bytes("junk")), /Excel/);
  assert.throws(() => LL.readStatement("a.csv", new Uint8Array([1, 0, 2])), /text CSV/);
  assert.throws(() => csv("hello\n1,2\n"), /columns/);
});
test("zip bomb is refused", () => {
  const bomb = LL.fflate.zipSync({ "xl/worksheets/sheet1.xml": new Uint8Array(30 * 1024 * 1024) });
  assert.ok(bomb.length < 2 * 1024 * 1024);
  assert.throws(() => LL.readStatement("a.xlsx", bomb), /Excel/);
});
test("statuses are cautious suggestions", () => {
  const r = report(), get = (m) => LL.statusOf(r.subscriptions.concat(r.regular).find((s) => s.merchant === m), r.to).key;
  assert.strictEqual(get("House Rent"), "essential");
  assert.strictEqual(get("Netflix"), "forgotten"); // price went up
  const old = { last: "2026-01-01", cycle: "monthly", category: "Entertainment", yearly: 6000 };
  assert.strictEqual(LL.statusOf(old, "2026-12-01").key, "uncertain");
});
