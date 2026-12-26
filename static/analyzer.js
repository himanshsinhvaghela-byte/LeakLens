// Finds the leaks: repeating payments, price rises, bank charges, double payments, and answers questions.
(function (LL) {
  const CYCLES = [["weekly", 6, 8, 52], ["monthly", 26, 35, 12], ["quarterly", 84, 98, 4], ["yearly", 355, 375, 1]];
  const STEP_DAYS = { weekly: 7, monthly: 30, quarterly: 91, yearly: 365 };
  const SUBSCRIPTION_TYPES = ["Entertainment", "Software", "Health & fitness", "Education", "Other"];
  const CHARGE_WORDS = /min(?:imum)? ?bal|non.?maint|sms ?(?:alert)? ?ch|annual (?:card )?fee|card annual|late (?:payment )?fee|over ?limit|bounce|return ch|penal|atm .*ch(?:arge|g)|maintenance ch|convenience fee|gst on|\bcharges?\b|chrg/i;
  const NOISE = new Set("upi dr cr pos ach nach ecs imps neft rtgs autopay mandate debit credit si ecom payment pay to by txn ref bil billpay d p2m p2a".split(" "));
  const MONTH_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const CATEGORY_WORDS = { food: "Food", shopping: "Shopping", transport: "Transport", travel: "Transport", bills: "Bills", entertainment: "Entertainment",
    software: "Software", health: "Health & fitness", education: "Education", investment: "Investment", rent: "Rent & EMI", emi: "Rent & EMI", cash: "Cash", transfer: "Transfer" };

  const titleCase = (s) => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const dayNumber = (iso) => Date.parse(iso) / 864e5;
  const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
  const sum = (list) => list.reduce((s, t) => s + t.amount, 0);
  const median = (list) => {
    const s = [...list].sort((a, b) => a - b), mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };
  const money = (n) => "₹" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(".00", "");
  const groupBy = (list, key) => {
    const groups = new Map();
    for (const item of list) {
      if (!groups.has(item[key])) groups.set(item[key], []);
      groups.get(item[key]).push(item);
    }
    return groups;
  };

  // 'UPI/DR/4421887/NETFLIX/netflix@icici/AutoPay' -> 'Netflix'
  function merchantOf(description) {
    for (const part of description.split(/[/|*\-]+/)) {
      if (part.includes("@")) continue;
      const words = (part.match(/[a-zA-Z0-9&.']+/g) || []).filter((w) => !NOISE.has(w.toLowerCase()) && !/\d{3,}|x{3,}/i.test(w));
      if (words.length) return titleCase(words.slice(0, 4).join(" "));
    }
    return titleCase(description.trim().slice(0, 30)) || "Unknown";
  }

  function cycleOf(dates) {
    const gaps = dates.slice(1).map((d, i) => dayNumber(d) - dayNumber(dates[i]));
    if (!gaps.length) return null;
    const mid = median(gaps);
    const found = CYCLES.find(([, low, high]) => low <= mid && mid <= high && gaps.filter((g) => low <= g && g <= high).length >= 0.7 * gaps.length);
    return found ? { name: found[0], perYear: found[3] } : null;
  }

  function stopAdvice(texts) {
    const joined = texts.join(" ").toLowerCase();
    if (joined.includes("upi")) return "Open your UPI app, go to AutoPay or Mandates, and cancel it there. NPCI's upihelp.npci.org.in also lists mandates.";
    if (/pos|ecom|card/.test(joined)) return "Cancel inside the service, then check standing instructions in your card's app.";
    if (/ach|ecs/.test(joined)) return "This is a bank mandate. Cancel with the company and ask your bank to stop the mandate.";
    return "Cancel inside the service, then check your next statement.";
  }

  function unusual(transactions) {
    const byCategory = groupBy(transactions, "category");
    const typical = (t) => median(byCategory.get(t.category).map((x) => x.amount));
    const usable = transactions.filter((t) => byCategory.get(t.category).length >= 5 && t.category !== "Bank charges");
    if (usable.length < 20) return [];
    const scores = LL.isolationScores(usable.map((t) => [t.amount, t.amount / typical(t)]));
    const limit = [...scores].sort((a, b) => b - a)[Math.floor(0.08 * scores.length)]; // the oddest 8%
    const found = new Map();
    usable.forEach((t, i) => {
      if (scores[i] > limit && t.amount >= 500 && t.amount >= 2 * typical(t)) {
        found.set(`${t.date}|${t.merchant}|${t.amount}`, { date: t.date, merchant: t.merchant, amount: t.amount,
          times: Math.round((10 * t.amount) / typical(t)) / 10, category: t.category });
      }
    });
    return [...found.values()].sort((a, b) => b.times - a.times).slice(0, 5);
  }

  function upcoming(repeating, lastDay) {
    const result = [];
    for (const r of repeating) {
      let due = addDays(r.last, STEP_DAYS[r.cycle]);
      if (r.cycle === "monthly") {
        const [y, m, d] = r.last.split("-").map(Number);
        const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        due = new Date(Date.UTC(y, m, Math.min(d, days))).toISOString().slice(0, 10);
      }
      // A payment that is long overdue has probably been stopped, so it is skipped.
      if (due >= addDays(lastDay, -7) && due <= addDays(lastDay, 31)) result.push({ date: due, merchant: r.merchant, amount: r.amount });
    }
    return result.sort((a, b) => a.date.localeCompare(b.date));
  }

  // corrections: a Map that lives only in this tab's memory.
  function analyse(transactions, corrections = new Map()) {
    const guesses = new Map();
    for (const t of transactions) {
      t.merchant = merchantOf(t.text);
      if (!guesses.has(t.merchant)) guesses.set(t.merchant, LL.categoryOf(t.merchant));
      t.category = corrections.get(t.merchant) || (CHARGE_WORDS.test(t.text) ? "Bank charges" : guesses.get(t.merchant));
    }
    const groups = groupBy(transactions, "merchant");
    const subscriptions = [], regular = [];
    for (const [merchant, items] of groups) {
      const category = items[items.length - 1].category;
      if (items.length < 3 || category === "Bank charges" || category === "Cash") continue;
      const cycle = cycleOf(items.map((t) => t.date));
      const amounts = items.map((t) => t.amount), typical = median(amounts), latest = amounts[amounts.length - 1];
      if (!cycle || amounts.filter((a) => Math.abs(a - typical) <= 0.35 * typical).length < 0.8 * amounts.length) continue;
      const entry = { merchant, category, cycle: cycle.name, amount: latest, yearly: Math.round(latest * cycle.perYear), times: items.length,
        last: items[items.length - 1].date, was: latest > amounts[0] * 1.05 ? amounts[0] : null, how: stopAdvice(items.map((t) => t.text)) };
      (SUBSCRIPTION_TYPES.includes(category) ? subscriptions : regular).push(entry);
    }
    const charges = transactions.filter((t) => t.category === "Bank charges").map((t) => ({ date: t.date, text: t.text, amount: t.amount }));
    const seen = new Map(), doubles = [];
    for (const t of transactions) {
      const key = `${t.date}|${t.merchant}|${t.amount}`;
      seen.set(key, (seen.get(key) || 0) + 1);
      if (seen.get(key) === 2 && t.amount >= 200 && !["Cash", "Transfer", "Bank charges"].includes(t.category)) {
        doubles.push({ date: t.date, merchant: t.merchant, amount: t.amount });
      }
    }
    const months = groupBy(transactions.map((t) => ({ month: t.date.slice(0, 7), amount: t.amount })), "month");
    const result = {
      count: transactions.length,
      from: transactions[0].date, to: transactions[transactions.length - 1].date,
      spent: Math.round(sum(transactions)),
      subscriptions: subscriptions.sort((a, b) => b.yearly - a.yearly),
      regular: regular.sort((a, b) => b.yearly - a.yearly),
      charges, charges_total: Math.round(sum(charges) * 100) / 100,
      doubles, doubles_total: Math.round(sum(doubles) * 100) / 100,
      categories: [...groupBy(transactions, "category")].map(([k, v]) => [k, Math.round(sum(v))]).sort((a, b) => b[1] - a[1]),
      months: [...months].map(([k, v]) => [k, Math.round(sum(v))]).sort((a, b) => a[0].localeCompare(b[0])),
      merchants: [...groups].map(([m, v]) => [m, v[v.length - 1].category, Math.round(sum(v))]).sort((a, b) => b[2] - a[2]),
    };
    result.unusual = unusual(transactions);
    result.upcoming = upcoming(subscriptions.concat(regular), result.to);
    result.letter = letter(result);
    return result;
  }

  function letter(result) {
    const amount = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const lines = result.charges.map((c) => `- ${c.date}: Rs ${amount(c.amount)} (${c.text})`)
      .concat(result.doubles.map((d) => `- ${d.date}: possible double payment of Rs ${amount(d.amount)} to ${d.merchant}`));
    if (!lines.length) return "";
    return "Subject: Request to review and reverse charges\n\nSir/Madam,\n\nPlease explain the entries below on my account and reverse any that were applied in error or can be waived.\n\n"
      + lines.join("\n") + "\n\nPlease reply in writing.\n\nName:\nAccount number (last 4 digits):\n";
  }

  // The model guesses WHAT is asked; plain code finds the month and name and does the maths.
  function answer(question, transactions) {
    const q = question.toLowerCase(), words = new Set(q.match(/[a-z]+/g) || []);
    const guess = LL.intentOf(q), parts = [];
    const safe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const names = [...new Set(transactions.map((t) => t.merchant))].sort((a, b) => b.length - a.length);
    const merchant = names.find((m) => {
      const first = m.toLowerCase().split(" ")[0];
      return new RegExp(`\\b${safe(m.toLowerCase())}\\b`).test(q) || (first.length > 3 && words.has(first) && !(first in CATEGORY_WORDS));
    });
    const category = CATEGORY_WORDS[Object.keys(CATEGORY_WORDS).find((w) => words.has(w))];
    let rows = transactions;
    if (merchant) { rows = rows.filter((t) => t.merchant === merchant); parts.push(`at ${merchant}`); }
    else if (category) { rows = rows.filter((t) => t.category === category); parts.push(`on ${category}`); }
    let month = MONTH_NAMES.findIndex((n) => n !== "may" && (words.has(n) || words.has(n.slice(0, 3)))) + 1;
    if (/\b(in|of|for) may\b/.test(q)) month = 5;
    if (q.includes("last month")) month = ((Number(transactions[transactions.length - 1].date.slice(5, 7)) + 10) % 12) + 1;
    if (month) { rows = rows.filter((t) => Number(t.date.slice(5, 7)) === month); parts.push("in " + titleCase(MONTH_NAMES[month - 1])); }
    const where = parts.length ? " " + parts.join(" ") : "";
    const known = "how what where which show total spent spend spending expense paid pay amount kitna kitni biggest largest highest charges charge fees penalty top".split(" ").some((w) => words.has(w));
    if (guess.probability < 0.3 || !(known || merchant || category)) return "I can answer questions like: How much did I spend on food in November? What was my biggest payment?";
    if (guess.label === "charges") {
      rows = rows.filter((t) => t.category === "Bank charges");
      return `Bank charges${where}: ${money(sum(rows))} across ${rows.length} ${rows.length === 1 ? "entry" : "entries"}.`;
    }
    if (!rows.length) return `I found no payments${where}.`;
    if (guess.label === "biggest") {
      const t = rows.reduce((a, b) => (b.amount > a.amount ? b : a));
      const when = new Date(t.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
      return `Your biggest payment${where} was ${money(t.amount)} to ${t.merchant} on ${when}.`;
    }
    if (guess.label === "top") {
      const top = [...groupBy(rows, "category")].map(([k, v]) => [k, sum(v)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return `Your top categories${where}: ` + top.map(([k, v]) => `${k} ${money(v)}`).join(", ") + ".";
    }
    if (guess.label === "count") return `${rows.length} payments${where}, ${money(sum(rows))} in total.`;
    return `You spent ${money(sum(rows))}${where} (${rows.length} payments).`;
  }

  const ESSENTIAL = ["Rent & EMI", "Bills", "Investment"];
  const STATUS = { active: "Active recurring payment", forgotten: "Possibly forgotten subscription",
    essential: "Essential recurring payment", uncertain: "Uncertain recurring payment" };

  // A first suggestion only. The user can change it, and LeakLens never calls a payment unnecessary.
  function statusOf(entry, statementEnd) {
    const overdue = dayNumber(statementEnd) - dayNumber(entry.last) > STEP_DAYS[entry.cycle] * 1.5;
    if (overdue) return { key: "uncertain", why: "No recent payment. It may already have stopped." };
    if (ESSENTIAL.includes(entry.category)) return { key: "essential", why: `Its category is ${entry.category}.` };
    if (!SUBSCRIPTION_TYPES.includes(entry.category) || entry.category === "Other") return { key: "uncertain", why: "Repeats, but it may not be a subscription." };
    if (entry.was) return { key: "forgotten", why: "The price went up. Check that you still want it." };
    if (entry.yearly / 12 < 250) return { key: "forgotten", why: "Small charge, under ₹250 a month, so easy to miss." };
    return { key: "active", why: "Paid regularly and recently." };
  }

  // The ONLY thing that may ever leave the browser (optional Gemini tips): numbers per fixed category.
  function tipsSummary(result) {
    return {
      months: result.months.length,
      spend_by_category: Object.fromEntries(result.categories),
      subscriptions_yearly_total: result.subscriptions.reduce((s, x) => s + x.yearly, 0),
      bank_charges: result.charges_total,
    };
  }

  Object.assign(LL, { merchantOf, analyse, answer, tipsSummary, statusOf, STATUS });
})((globalThis.LL = globalThis.LL || {}));
