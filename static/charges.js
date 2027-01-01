// Charge details: when money was cut, how much, why, and a ready enquiry message.
// Everything stays in this browser tab. Nothing is sent or saved.
(function () {
  const { el, rupees, day } = LL.ui;

  // What the words in a bank entry usually mean.
  const PURPOSES = [
    [/sms|alert ?ch/i, "SMS alert charge", "Fee for the messages the bank sends about your account."],
    [/min(imum)? ?bal|non.?maint|\bamb\b/i, "Minimum balance charge", "Usually cut when the average balance stayed below what the account needs."],
    [/annual|card.*fee|amc/i, "Annual or card fee", "Yearly fee for a debit card or account service."],
    [/late (payment )?fee/i, "Late payment fee", "Usually cut when a payment was made after its due date."],
    [/bounce|return ch|ecs ret|nach ret/i, "Bounce or return charge", "Usually cut when an automatic payment or cheque failed."],
    [/atm/i, "ATM charge", "Usually for using an ATM beyond the free limit."],
    [/over ?limit/i, "Over limit charge", "Usually for spending beyond a card limit."],
    [/penal/i, "Penalty", "The bank has added a penalty. Ask which rule was applied."],
    [/convenience/i, "Convenience fee", "Extra fee for using a payment method."],
    [/gst|tax/i, "Tax (GST)", "Tax added on a bank service or charge."],
    [/int(erest)?\b/i, "Interest", "Interest cut by the bank."],
  ];
  const purposeOf = (text) => {
    const found = PURPOSES.find(([words]) => words.test(text));
    return found ? { name: found[1], why: found[2] }
      : { name: "Purpose not clear", why: "The statement does not say why. Ask your bank." };
  };

  // Hide personal details: long numbers, phone numbers, e-mail and UPI IDs.
  const hide = (text) => text.replace(/[\w.\-]+@[\w.\-]+/g, "[ID hidden]").replace(/\d{9,}/g, (n) => "XXXX" + n.slice(-4));
  const timeOf = (t) => t.time || (/\b([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d)?\b/.exec(t.text) || [""])[0] || "Not in your statement";

  const enquiry = (t) => `Subject: Enquiry about a deduction of ${rupees(t.amount)} on ${day(t.date)}

Sir/Madam,

An amount of ${rupees(t.amount)} was deducted from my account.
Date: ${day(t.date)}
Time: ${timeOf(t)}
Entry in statement: ${hide(t.text)}

Please tell me the reason for this charge and the rule under which it was applied. If it was applied by mistake or can be waived, please reverse it.

Please reply in writing.

Name:
Account number (last 4 digits only):
`;

  // Build the card once and place it on the Spending Analysis page.
  const card = el("div", undefined, "card");
  const tabs = el("div", undefined, "chips");
  const search = el("div", undefined, "ask");
  const input = el("input");
  const summary = el("p", undefined, "muted");
  const list = el("ul", undefined, "list scroll");
  const panel = el("div");
  input.type = "text";
  input.inputMode = "decimal";
  input.autocomplete = "off";
  input.placeholder = "Search an amount, for example 2";
  input.setAttribute("aria-label", "Search by amount");
  search.append(input);
  card.append(el("h2", "Charge details"), el("p", "See when money was cut and why. Press Enquiry to get a message for your bank.", "muted"),
    tabs, search, summary, list, panel);
  const letterBox = document.getElementById("letter-box");
  letterBox.parentNode.insertBefore(card, letterBox);

  let tab = "charges", shownData = null;
  const TABS = [["charges", "Bank charges"], ["small", "Small cuts up to ₹50"], ["all", "All payments"]];

  function showEnquiry(t) {
    const message = el("pre", enquiry(t)), copy = el("button", "Copy message", "btn");
    copy.type = "button";
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(message.textContent); toast("Copied"); }
      catch { toast("Copy is blocked. Select the text instead."); }
    };
    panel.replaceChildren(el("h2", "Your enquiry message"), message, copy,
      el("p", "Send it from your bank's official app, website or branch. Never share your OTP, PIN or full card number.", "muted"),
      el("p", "If the bank rejects it, or does not reply in 30 days, you can complain to the RBI Ombudsman at cms.rbi.org.in.", "muted"));
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function render() {
    panel.replaceChildren();
    if (transactions !== shownData) { shownData = transactions; input.value = ""; tab = "charges"; } // new statement: start fresh
    if (!transactions) { input.value = ""; list.replaceChildren(); summary.textContent = ""; return; }
    tabs.replaceChildren(...TABS.map(([key, label]) => {
      const button = el("button", label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(tab === key));
      button.onclick = () => { tab = key; render(); };
      return button;
    }));
    let rows = transactions.filter((t) => tab === "all" || (tab === "charges" ? t.category === "Bank charges" : t.amount <= 50));
    const wanted = input.value.replace(/[₹,\s]/g, "");
    if (wanted) rows = transactions.filter((t) => t.amount === Number(wanted)); // search looks at every payment
    rows = rows.slice().reverse();
    summary.textContent = `${rows.length} ${rows.length === 1 ? "entry" : "entries"}, ${rupees(rows.reduce((s, t) => s + t.amount, 0))} in total`;
    list.replaceChildren(...(rows.length ? rows.slice(0, 100).map((t) => {
      const li = el("li"), info = el("div", undefined, "info"), button = el("button", "Enquiry", "btn quiet");
      const purpose = t.category === "Bank charges" ? purposeOf(t.text) : { name: t.merchant, why: `Category: ${t.category}.` };
      info.append(el("b", purpose.name), el("small", `Date: ${day(t.date)}. Time: ${timeOf(t)}.`), el("small", purpose.why), el("small", "Statement entry: " + hide(t.text)));
      button.type = "button";
      button.onclick = () => showEnquiry(t);
      li.append(info, el("span", rupees(t.amount), "money"), button);
      return li;
    }) : [el("li", "Nothing found.", "none")]));
    if (rows.length > 100) summary.textContent += ". Showing the latest 100. Search an amount to narrow it.";
  }

  input.oninput = render;
  // app.js redraws the #charges list whenever a statement is loaded, changed or cleared.
  new MutationObserver(render).observe(document.getElementById("charges"), { childList: true });
})();
