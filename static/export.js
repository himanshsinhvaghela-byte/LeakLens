// Download a report and calendar reminders. Both files are made on your device.
(function () {
  // A cell starting with = + - @ could run as a formula in Excel, so it gets a quote mark in front.
  const cell = (v) => {
    let text = String(v);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const reportCsv = (r, statusName) => [
    ["LeakLens report", `${r.from} to ${r.to}`], ["Total spent", r.spent], [],
    ["Recurring payment", "Status", "Amount", "How often", "Yearly estimate", "Last paid"],
    ...r.recurring.map((s) => [s.merchant, statusName(s), s.amount, s.cycle, s.yearly, s.last]), [],
    ["Bank charge date", "Entry", "Amount"], ...r.charges.map((c) => [c.date, c.text, c.amount]), [],
    ["Category", "Spent"], ...r.categories,
  ].map((row) => row.map(cell).join(",")).join("\r\n");

  const ics = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/[\r\n]+/g, " ");
  function reminders(upcoming) {
    const stamp = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
    const events = upcoming.flatMap((u, i) => {
      const start = new Date(u.date + "T00:00Z");
      return ["BEGIN:VEVENT", `UID:leaklens-${i}-${stamp(start)}@local`, `DTSTAMP:${stamp(new Date())}T000000Z`,
        `DTSTART;VALUE=DATE:${stamp(start)}`, `DTEND;VALUE=DATE:${stamp(new Date(start.getTime() + 864e5))}`,
        `SUMMARY:${ics(`${u.merchant} payment expected (Rs ${u.amount})`)}`,
        "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Payment expected tomorrow", "END:VALARM", "END:VEVENT"];
    });
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LeakLens//EN", ...events, "END:VCALENDAR", ""].join("\r\n");
  }
  Object.assign(LL, { reportCsv, reminders });

  if (typeof document === "undefined") return;
  const save = (name, type, text) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  document.getElementById("download-report").onclick = () => {
    save("LeakLens report.csv", "text/csv;charset=utf-8", "\ufeff" + reportCsv(result, (s) => LL.STATUS[statusOf(s).key]));
    toast("Report downloaded. It contains your financial data, so keep it safe.");
  };
  document.getElementById("print-report").onclick = () => window.print();
  document.getElementById("download-reminders").onclick = () => {
    const now = new Date(), today = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const next = result.upcoming.filter((u) => u.date >= today);
    if (!next.length) return toast("No upcoming payments. Use a recent statement.");
    save("LeakLens reminders.ics", "text/calendar;charset=utf-8", reminders(next));
    toast(`${next.length} reminders downloaded. Open the file to add them to your calendar.`);
  };
})();
