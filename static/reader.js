// Reads a CSV or Excel statement INSIDE THE BROWSER. Nothing here talks to the network.
(function (LL) {
  const MAX_FILE = 2 * 1024 * 1024, MAX_PDF = 10 * 1024 * 1024, MAX_UNZIPPED = 20 * 1024 * 1024, MAX_ROWS = 20000, MAX_COLS = 60;
  const NAMES = {
    date: ["date", "tran date", "trans date", "txn date", "transaction date", "value date", "posting date"],
    text: ["description", "narration", "particulars", "transaction remarks", "transaction particulars", "txn remarks", "remarks", "details", "transaction details"],
    debit: ["debit", "withdrawal", "withdrawal amt", "withdrawals", "debit amount", "withdrawal amount", "dr"],
    credit: ["credit", "deposit", "deposit amt", "deposits", "credit amount", "deposit amount", "cr"],
    amount: ["amount", "transaction amount"],
    type: ["type", "dr/cr", "cr/dr", "drcr"],
    time: ["time", "txn time", "tran time", "transaction time"],
  };
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

  // Check name and size BEFORE the file is read.
  function checkFile(name, size) {
    if (!/\.(csv|xlsx|pdf)$/i.test(name)) throw new Error("Upload a .pdf, .csv or .xlsx statement.");
    if (!size) throw new Error("That file is empty.");
    const pdf = /\.pdf$/i.test(name);
    if (size > (pdf ? MAX_PDF : MAX_FILE)) throw new Error(`The file is larger than ${pdf ? 10 : 2} MB.`);
  }

  function parseCsv(bytes) {
    if (bytes.includes(0)) throw new Error("That is not a text CSV file.");
    let text;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { text = new TextDecoder("windows-1252").decode(bytes); }
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length && rows.length < MAX_ROWS; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && cell === "") quoted = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  const unescapeXml = (s) => s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (all, e) => {
    if (e[0] !== "#") return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[e];
    const code = parseInt(e.slice(e[1] === "x" ? 2 : 1), e[1] === "x" ? 16 : 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
  const textOf = (xml) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?t>/g)].map((m) => unescapeXml(m[1])).join("");

  // An .xlsx file is a zip of XML files. We only unpack the text table and the sheets.
  function parseXlsx(bytes) {
    const bad = new Error("That Excel file could not be opened. Is it password protected?");
    if (!(bytes[0] === 0x50 && bytes[1] === 0x4b)) throw bad;
    let files, total = 0;
    try {
      files = LL.fflate.unzipSync(bytes, {
        filter: (f) => {
          if (!/^xl\/(sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(f.name)) return false;
          total += f.originalSize;
          if (total > MAX_UNZIPPED) throw new Error("zip too large"); // stops "zip bombs"
          return true;
        },
      });
    } catch { throw bad; }
    const decode = (name) => new TextDecoder().decode(files[name]);
    const shared = files["xl/sharedStrings.xml"]
      ? [...decode("xl/sharedStrings.xml").matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => textOf(m[1])) : [];
    const sheets = Object.keys(files).filter((n) => n.startsWith("xl/worksheets/"))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (!sheets.length) throw bad;
    return sheets.map((name) => {
      const rows = [];
      for (const [, body] of decode(name).matchAll(/<(?:\w+:)?row(?:\s[^>]*?)?(?<!\/)>([\s\S]*?)<\/(?:\w+:)?row>/g)) {
        if (rows.length >= MAX_ROWS) break;
        const row = [];
        let next = 0;
        for (const [, attrs, inner = ""] of body.matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
          const ref = /\br="([A-Z]+)\d+"/.exec(attrs || "");
          const column = ref ? [...ref[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : next;
          next = column + 1;
          if (column >= MAX_COLS) continue;
          const type = /\bt="(\w+)"/.exec(attrs || "")?.[1];
          const value = /<(?:\w+:)?v>([^<]*)</.exec(inner)?.[1];
          if (type === "s") row[column] = shared[Number(value)] ?? "";
          else if (type === "inlineStr") row[column] = textOf(inner);
          else if (value === undefined) row[column] = "";
          else row[column] = type === "str" || type === "d" ? unescapeXml(value) : Number(value);
        }
        rows.push(Array.from(row, (v) => v ?? ""));
      }
      return rows;
    });
  }

  const cleanHeader = (cell) => String(cell ?? "").toLowerCase().replace(/\(.*?\)|\.|₹|inr/g, "").trim().split(/\s+/).join(" ");

  function isoDate(y, m, d) {
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null;
  }

  function parseDate(value) {
    // Excel stores a date as a day number counted from 30 December 1899.
    if (typeof value === "number") {
      return value > 20000 && value < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 864e5).toISOString().slice(0, 10) : null;
    }
    const text = String(value ?? "").trim();
    const year = (y) => (y.length === 4 ? Number(y) : Number(y) + (Number(y) < 69 ? 2000 : 1900));
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/.exec(text);
    if (m) return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));
    m = /^(\d{1,2})([/-])(\d{1,2})\2(\d{4}|\d{2})$/.exec(text);
    if (m) return isoDate(year(m[4]), Number(m[3]), Number(m[1]));
    m = /^(\d{1,2})([ -])([A-Za-z]{3})\2(\d{4}|\d{2})$/.exec(text);
    if (m && MONTHS.includes(m[3].toLowerCase())) return isoDate(year(m[4]), MONTHS.indexOf(m[3].toLowerCase()) + 1, Number(m[1]));
    return null;
  }

  // Separates a time from the date cell, if the bank has written one.
  function splitDate(value) {
    if (typeof value === "number") {
      const minutes = Math.floor((value % 1) * 1440 + 0.001);
      return [Math.floor(value), minutes ? `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}` : ""];
    }
    const m = /^(.+?)[ T]+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp][Mm])?)$/.exec(String(value ?? "").trim());
    return m ? [m[1], m[2]] : [value, ""];
  }

  function parseMoney(value) {
    const text = String(value ?? "").toLowerCase().replace(/[,₹\s]|inr|rs\.?/g, "").replace(/(dr|cr)$/, "");
    const number = Math.abs(Number(text));
    return text && number < 1e11 ? number : 0;
  }

  // Long digit runs (account, card or reference numbers) are hidden as soon as the row is read.
  const mask = (text) => text.replace(/\d{9,}/g, (n) => "XXXX" + n.slice(-4));

  function fromRows(rows) {
    let columns, start;
    for (let index = 0; index < Math.min(rows.length, 40) && start === undefined; index++) {
      const headers = rows[index].map(cleanHeader), found = {};
      for (const [key, names] of Object.entries(NAMES)) {
        const name = names.find((n) => headers.includes(n));
        if (name) found[key] = headers.indexOf(name);
      }
      if ("date" in found && "text" in found && ("debit" in found || "amount" in found)) { columns = found; start = index + 1; }
    }
    if (start === undefined) throw new Error("Could not find the columns. The file needs Date, Description and Debit (or Amount).");
    const cell = (row, key) => (key in columns ? row[columns[key]] : undefined);
    const transactions = [];
    for (const row of rows.slice(start)) {
      const [dayPart, timeInDate] = splitDate(cell(row, "date"));
      const date = parseDate(dayPart), text = String(cell(row, "text") ?? "").trim();
      if (!date || !text) continue;
      let amount = 0;
      if ("debit" in columns) amount = parseMoney(cell(row, "debit"));
      else {
        const raw = String(cell(row, "amount") ?? "").trim(), kind = String(cell(row, "type") ?? "").trim().toLowerCase();
        const isDebit = kind ? kind.startsWith("d") : raw.startsWith("-") || raw.toLowerCase().endsWith("dr");
        if (isDebit) amount = parseMoney(raw);
      }
      const [, separate] = splitDate("x " + String(cell(row, "time") ?? "").trim());
      const time = separate || timeInDate;
      if (amount > 0) transactions.push({ date, text: mask(text).slice(0, 200), amount: Math.round(amount * 100) / 100, ...(time && { time }) });
    }
    if (!transactions.length) throw new Error("No money going out was found in this file.");
    return transactions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  function readStatement(name, bytes) {
    checkFile(name, bytes.length);
    if (/\.csv$/i.test(name)) return fromRows(parseCsv(bytes));
    let problem;
    for (const rows of parseXlsx(bytes)) {
      try { return fromRows(rows); } catch (error) { problem = problem || error; }
    }
    throw problem;
  }

  Object.assign(LL, { checkFile, readStatement, fromRows });
})((globalThis.LL = globalThis.LL || {}));
