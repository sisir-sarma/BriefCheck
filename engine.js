/* BriefCheck engine: rule-based, runs entirely in the browser. */
(function (root) {
const VAGUE = [
 [/\b(modern|nice|good[- ]looking|beautiful|attractive|cool|clean|sleek|premium|professional|classy|stylish|catchy|eye[- ]catching|fancy)\b/i, w=>`What does "${w}" mean to you? Please share 2-3 examples you like.`],
 [/\b(simple|easy|basic|user[- ]friendly|intuitive|smooth|seamless)\b/i, w=>`For "${w}": which tasks must a first-time user complete without help?`],
 [/\b(fast|quick(?:ly)?|asap|as soon as possible|soon|urgent(?:ly)?)\b/i, w=>`You wrote "${w}". What exact date or speed target do you mean?`],
 [/\b(cheap|affordable|low[- ]cost|reasonable|not too expensive)\b/i, w=>`You wrote "${w}". What is the maximum budget?`],
 [/\b(some|few|several|many|a lot of|lots of|various)\b/i, w=>`You wrote "${w}". How many exactly, and which ones?`],
 [/\b(etc\.?|and so on|and more|or something|stuff|things like that|the usual|and all)(?!\w)/i, w=>`You wrote "${w}". Please list everything that is included.`],
 [/\b(maybe|might|probably|possibly|perhaps|if possible|later on|not sure|unsure|i think|we think|kind of|sort of|optional(?:ly)?|not (?:yet )?(?:fixed|decided|final))(?!\w)/i, w=>`Is the part marked "${w}" required in the first version?`],
 [/\b(like (?:amazon|swiggy|zomato|uber|instagram|facebook|flipkart|airbnb|netflix|whatsapp|youtube))\b/i, w=>`You wrote "${w}". Which specific features of it do you need?`],
 [/\b(better|improved?|engaging|interactive|powerful|robust|scalable|secure)\b/i, w=>`How will we measure "${w}"?`]
];
const FEATURES = [
 ["Online ordering", /\b(online order\w*|order(?:ing)? online|food order\w*|place orders?)\b/i, "Is it delivery, pickup or both, and how are new orders received?"],
 ["Online payments", /\b(payments?|pay online|upi|razorpay|stripe|checkout)\b/i, "Which payment methods and gateway, and who handles refunds?"],
 ["Booking / reservations", /\b(bookings?|book (?:a |an )?(?:table|slot|appointment|room|seat|ticket)s?|reservations?|appointments?|reserve a)\b/i, "How are bookings confirmed, changed and cancelled?"],
 ["User accounts / login", /\b(log ?in|sign[- ]?(?:in|up)|user accounts?|registration|register)\b/i, "Who needs an account, and what can each type of user do?"],
 ["Admin panel", /\b(admin|dashboard|back ?office|content management|cms)\b/i, "Who will use the admin area, and what must they be able to change?"],
 ["Product / menu listing", /\b(menu|catalog(?:ue)?|product (?:list\w*|pages?)|products)\b/i, "Who supplies the item names, prices and photos, and how often do they change?"],
 ["Shopping cart", /\b(cart|basket|e-?commerce|online (?:store|shop))\b/i, "Are stock limits, delivery charges or discount codes needed?"],
 ["Contact form", /\b(contact (?:form|us|page)|enquiry|inquiry)\b/i, "Where should contact messages be delivered?"],
 ["Search and filters", /\b(search|filters?)\b/i, "What should users be able to search or filter by?"],
 ["Notifications", /\b(notifications?|reminders?|alerts?|sms|email updates?)\b/i, "Which events send a message, to whom, and by which channel?"],
 ["Photo gallery", /\b(gallery|portfolio)\b/i, "How many images are there, and who provides them?"],
 ["Map / location", /\b(maps?|location|directions)\b/i, "Which address or addresses should be shown?"],
 ["Reviews / ratings", /\b(reviews?|ratings?|testimonials?)\b/i, "Are reviews moderated before they appear?"],
 ["Chat", /\b(chat(?:bot)?|live support)\b/i, "Is the chat answered by a person or automated, and during which hours?"],
 ["Reports / analytics", /\b(reports?|analytics|statistics)\b/i, "Which numbers must the reports show, and who reads them?"]
];
const DECISIONS = [
 ["Main goal and success measure", /\b(goal|so that|in order to|aim|objective|increase|reduce|success)\b/i, "What is the main goal, and how will you judge that it succeeded?"],
 ["Target users", /\b(users|customers?|students?|clients?|visitors?|audience|members?|staff|patients?|parents|teachers)\b/i, "Who will use this?"],
 ["Deadline", null, "What is the delivery date?"],
 ["Budget", null, "What is the budget or budget range?"],
 ["Platform / devices", /\b(web ?(?:site|app|page)|android|ios|iphone|mobile|desktop|browser|responsive|landing page)\b/i, "Should it be a website, Android app, iOS app or a combination?"],
 ["Content and assets", /\b(content|photos?|images?|logo|text|copy|videos?)\b/i, "Who provides the text, images and logo, and by when?"],
 ["Design and branding", /\b(design|brand\w*|colou?rs?|theme|fonts?|style)\b/i, "Do you have brand colours, a logo or designs we must follow?"],
 ["Hosting and maintenance", /\b(host\w*|domain|deploy\w*|maint\w*|server)\b/i, "Who pays for hosting and the domain, and who maintains it after delivery?"],
 ["Review and approval", /\b(approv\w*|revisions?|feedback|sign[- ]off)\b/i, "Who approves the work, and how many rounds of revisions are included?"]
];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?:\\s+\\d{4})?|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}|(?:next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|next (?:week|month)|(?:the )?end of (?:the )?(?:week|month|year|${MONTH}))`;
const DEADLINE = new RegExp(`\\b(?:(?:by|before|on|deadline(?: is)?:?|due(?: on| by)?:?)\\s+${DATE}|(?:within|in)\\s+(?:\\d+|one|two|three|four|six)\\s+(?:days?|weeks?|months?))\\b`, "i");
const BUDGET = /(?:(?:₹|\$|€|£|\brs\.?|\binr|\busd)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakhs?|thousand))?|\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|thousand)?\s?(?:rupees|dollars|inr|usd)\b|(?<=\bbudget\D{0,20})\d[\d,]*(?:\s?(?:k|lakhs?|thousand))?)/i;
const REQUIRE = /\b(need|needs|want|wants|should|must|require[sd]?|include|add|build|make|create|develop|design|have|has|show|allow|let|with|looking for|support)\b/i;
const NEGATE = /\b(no|without|(?:won'?t|doesn'?t|does not|will not) (?:need|want)|don'?t (?:need|want)|do not (?:need|want)|not (?:need|want)(?:ed)?|skip|exclude)\b/i;
const NOT_NEEDED = /^\W*(?:\w+\W+){0,3}(?:is |are )?(?:not (?:needed|required)|isn'?t needed)/i;

function sentences(text) {
  return text.replace(/\b(rs|e\.g|i\.e|etc|mr|mrs|dr|vs)\./gi, m => m.replace(/\./g, "\u0001"))
    .split(/\n+|;|(?<=[.!?])\s+/)
    .map(s => s.replace(/\u0001/g, ".").replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(s => /[a-z0-9]/i.test(s));
}
const uniq = a => [...new Set(a)];
function projectType(t) {
  const m = t.match(/\b(mobile app|android app|ios app|web ?app|website|web ?site|landing page|app|dashboard|portal|online store|system|logo|chatbot)\b/i);
  return m ? m[1].toLowerCase() : "project";
}

function analyse(raw) {
  const text = String(raw || "").trim();
  const confirmed = [], unclear = [], questions = [], wanted = [], excluded = [];
  let deadline = "", budget = "";
  for (const s of sentences(text.replace(/[\u2018\u2019]/g, "'"))) {
    const hits = [];
    for (const [re, ask] of VAGUE) {
      const m = s.match(re);
      if (m) { hits.push(m[1]); questions.push(ask(m[1].toLowerCase())); }
    }
    const isQuestion = /\?$/.test(s);
    if (isQuestion) questions.push(`You asked: "${s}" Should this be part of the scope?`);
    if (hits.length) unclear.push(`"${s}" (unclear: ${uniq(hits).join(", ")})`);
    else if (isQuestion) unclear.push(`"${s}" (asked as a question, not a firm requirement)`);
    // Facts are read clause by clause, so one hedged clause does not hide a firm one.
    for (const c of s.split(/,\s+|\bbut\b|\band (?=maybe|possibly|probably|perhaps)/i)) {
      const hedged = isQuestion || VAGUE[6][0].test(c);
      if (hedged) continue;
      const d = c.match(DEADLINE), b = c.match(BUDGET);
      if (d && !deadline) deadline = d[0];
      if (b && !budget) budget = b[0];
      for (const [name, re] of FEATURES) {
        const m = c.match(re);
        if (!m) continue;
        const before = c.slice(0, m.index), after = c.slice(m.index + m[0].length);
        const no = (NEGATE.test(before) && !/\b(with|but|need|want)\b/i.test(before.split(NEGATE).pop())) || NOT_NEEDED.test(after);
        (no ? excluded : wanted).push(name);
      }
    }
    if (!hits.length && !isQuestion && (REQUIRE.test(s) || DEADLINE.test(s) || BUDGET.test(s) || NEGATE.test(s))) confirmed.push(s);
  }
  const conflicts = uniq(wanted).filter(f => excluded.includes(f));
  conflicts.forEach(f => {
    unclear.push(`${f}: the request both asks for it and rules it out`);
    questions.push(`Conflict: do you want "${f}" or not?`);
  });
  const features = uniq(wanted).filter(f => !conflicts.includes(f));
  const out = uniq(excluded).filter(f => !conflicts.includes(f));
  features.forEach(f => confirmed.push(`Feature: ${f}`));
  out.forEach(f => confirmed.push(`Out of scope: ${f}`));
  if (deadline) confirmed.push(`Deadline: ${deadline}`);
  if (budget) confirmed.push(`Budget: ${budget}`);

  const decisions = [];
  for (const [name, re, ask] of DECISIONS) {
    const found = name === "Deadline" ? deadline : name === "Budget" ? budget : re.test(text);
    if (!found) { decisions.push(name); questions.push(ask); }
  }
  FEATURES.forEach(([name, , ask]) => { if (features.includes(name)) { decisions.push(`${name} details`); questions.push(ask); } });

  const type = projectType(text);
  const deliverables = [
    "Written scope approved by the client",
    `Design draft of the ${type}`,
    ...features.map(f => `${f}, built and working`),
    `Working ${type} tested on the agreed devices`,
    "Source files, access details and handover notes"
  ];
  return { title: `Draft brief: ${type}`, original: text, confirmed: uniq(confirmed), unclear: uniq(unclear),
    decisions, deliverables, questions: uniq(questions) };
}

const SECTIONS = [
  ["confirmed", "Confirmed requirements"], ["unclear", "Unclear wording"], ["decisions", "Decisions still missing"],
  ["deliverables", "Deliverables checklist"], ["questions", "Questions for the client"]
];
function toText(brief, checked) {
  let t = `${brief.title}\n\nOriginal request\n${brief.original.split("\n").map(l => "> " + l).join("\n")}\n`;
  for (const [key, label] of SECTIONS) {
    const items = brief[key].map((v, i) => [v.trim(), i]).filter(x => x[0]);
    t += `\n${label}\n` + (items.length ? items.map(([v, i], n) =>
      key === "deliverables" ? `[${checked && checked[i] ? "x" : " "}] ${v}` :
      key === "questions" ? `${n + 1}. ${v}` : `- ${v}`).join("\n") : "- None") + "\n";
  }
  return t;
}
const api = { analyse, toText, sentences, SECTIONS };
if (typeof module !== "undefined") module.exports = api; else root.BriefCheck = api;
})(this);
