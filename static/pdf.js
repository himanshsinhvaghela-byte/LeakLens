// Reads a PDF statement inside the browser. The PDF and its password never leave the device.
(function (LL) {
  const MAX_PAGES = 100;
  const AMOUNT = /^[-+]?(?:₹|rs\.?|inr)?\s*(?:\d[\d,]*)(?:\.\d{1,2})?\s*(?:dr|cr)?\.?$/i;
  const DATE = /^\d{1,2}[\/\- ](?:\d{1,2}|[A-Za-z]{3})[\/\- ]\d{2,4}$|^\d{4}-\d{2}-\d{2}$/;
  const HEAD = {
    date: /^(tran|trans|txn|transaction|posting|value)?\.? ?date$/,
    text: /^(description|narration|particulars|remarks|details|transaction (remarks|particulars|details)|txn remarks)$/,
    debit: /^(debit|withdrawals?|withdrawal amt|debit amount|withdrawal amount|dr)$/,
    credit: /^(credit|deposits?|deposit amt|credit amount|deposit amount|cr)$/,
    amount: /^(amount|transaction amount)$/, type: /^(type|dr ?\/ ?cr|cr ?\/ ?dr)$/, balance: /balance/,
  };
  const clean = (s) => s.toLowerCase().replace(/\(.*?\)|\.|₹|inr/g, "").trim().replace(/\s+/g, " ");
  const kindOf = (text) => Object.keys(HEAD).find((k) => HEAD[k].test(clean(text)));
  const gap = (a, b) => Math.max(0, a.x0 - b.x1, b.x0 - a.x1);

  // Words on the same height form a line. Words almost touching form one cell.
  function toLines(items) {
    const lines = [];
    for (const item of [...items].sort((a, b) => b.y - a.y || a.x0 - b.x0)) {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line.y - item.y) <= Math.max(2, item.size * 0.4)) line.items.push(item);
      else lines.push({ y: item.y, size: item.size, items: [item] });
    }
    for (const line of lines) {
      const cells = [];
      for (const item of line.items.sort((a, b) => a.x0 - b.x0)) {
        const last = cells[cells.length - 1];
        if (last && item.x0 - last.x1 < item.size * 0.6) { last.text += (item.x0 - last.x1 > 1 ? " " : "") + item.text; last.x1 = item.x1; }
        else cells.push({ ...item });
      }
      line.cells = cells;
    }
    return lines;
  }

  // pages = [[{text, x0, x1, y, size}]] -> table rows in the same shape as a CSV file.
  function tableFromPages(pages) {
    const ORDER = ["date", "text", "debit", "credit", "amount", "type", "balance"];
    const TITLES = ["Date", "Description", "Debit", "Credit", "Amount", "Type", "Balance"];
    let columns = null, current = null;
    const rows = [];
    for (const items of pages) {
      let lastY = null, extra = 0;
      current = null;
      for (const line of toLines(items)) {
        const found = {};
        for (const cell of line.cells) { const k = kindOf(cell.text); if (k && !found[k]) found[k] = cell; }
        if (found.date && found.text && (found.debit || found.amount)) { columns = found; current = null; continue; }
        if (!columns) continue;
        const row = {};
        const put = (key, text) => (row[key] = row[key] ? row[key] + " " + text : text);
        for (const cell of line.cells) {
          const money = ["debit", "credit", "amount", "balance"].filter((k) => columns[k]);
          if (DATE.test(cell.text.trim()) && gap(cell, columns.date) < 40) { if (!row.date) row.date = cell.text.trim(); }
          else if (AMOUNT.test(cell.text.trim()) && money.some((k) => gap(cell, columns[k]) < 45)) {
            const mid = (c) => (c.x0 + c.x1) / 2;
            put(money.sort((a, b) => gap(cell, columns[a]) - gap(cell, columns[b]) || Math.abs(mid(cell) - mid(columns[a])) - Math.abs(mid(cell) - mid(columns[b])))[0], cell.text.trim());
          } else if (columns.type && /^(dr|cr)\.?$/i.test(cell.text.trim())) put("type", cell.text.trim());
          else if (cell.x1 > columns.text.x0 - 30 && money.every((k) => cell.x0 < columns[k].x0)) put("text", cell.text.trim());
        }
        if (row.date) { current = row; rows.push(row); lastY = line.y; extra = 0; }
        // A long description can continue on the lines just below.
        else if (current && row.text && Object.keys(row).length === 1 && lastY - line.y < line.size * 2 && extra < 3 && !/total|balance|page \d|statement/i.test(row.text)) {
          current.text = (current.text || "") + " " + row.text; lastY = line.y; extra++;
        } else current = null;
      }
    }
    if (!columns) return [];
    const used = ORDER.filter((k) => columns[k]);
    return [used.map((k) => TITLES[ORDER.indexOf(k)]), ...rows.map((r) => used.map((k) => r[k] || ""))];
  }

  let library;
  async function readPdf(bytes, askPassword) {
    if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") throw new Error("That is not a PDF file.");
    library = library || (await import("/static/vendor/pdf.min.js"));
    library.GlobalWorkerOptions.workerSrc = "/static/vendor/pdf.worker.min.js";
    const task = library.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: true, verbosity: 0 });
    let cancelled = false;
    task.onPassword = async (give, reason) => {
      const password = await askPassword(reason === 2);
      if (password === null) { cancelled = true; task.destroy(); } else give(password);
    };
    let document_;
    try { document_ = await task.promise; }
    catch { throw new Error(cancelled ? "The PDF was not opened." : "That PDF could not be opened."); }
    try {
      if (document_.numPages > MAX_PAGES) throw new Error("That PDF has more than 100 pages. Download a shorter period.");
      const pages = [];
      for (let n = 1; n <= document_.numPages; n++) {
        const content = await (await document_.getPage(n)).getTextContent();
        pages.push(content.items.filter((i) => i.str && i.str.trim()).map((i) => ({
          text: i.str, x0: i.transform[4], x1: i.transform[4] + i.width, y: i.transform[5], size: Math.abs(i.transform[3]) || 10,
        })));
      }
      if (!pages.some((p) => p.length)) throw new Error("This PDF is a scanned picture, so it has no text to read. Download a CSV or Excel statement.");
      const rows = tableFromPages(pages);
      if (rows.length < 2) throw new Error("This PDF layout could not be read. Download a CSV or Excel statement.");
      return LL.fromRows(rows);
    } finally { await task.destroy(); }
  }

  Object.assign(LL, { readPdf, tableFromPages });
})((globalThis.LL = globalThis.LL || {}));
