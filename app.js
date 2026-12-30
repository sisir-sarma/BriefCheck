(function () {
const $ = id => document.getElementById(id);
const { analyse, toText, SECTIONS } = BriefCheck;
const KEY = "briefcheck-v1";
const SAMPLE = `Hi! We need a modern website for our restaurant with online ordering and a menu page.
It should look nice and load fast. Maybe table booking later on.
We don't need user login. We want it live by 15 February, budget is around Rs. 30,000.
Can you also handle our social media?`;
let brief = null, checked = [], edited = false;

const save = () => { try { brief ? localStorage.setItem(KEY, JSON.stringify({ brief, checked, edited, request: $("request").value }))
  : localStorage.removeItem(KEY); } catch (e) {} };
const changed = () => { edited = true; $("status").textContent = ""; $("fallback").hidden = true; save(); };
const grow = t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; };
function el(tag, props) { return Object.assign(document.createElement(tag), props); }

function render() {
  $("result").hidden = !brief;
  if (!brief) return;
  $("title").value = brief.title;
  $("original").textContent = brief.original;
  $("sections").replaceChildren(...SECTIONS.map(([key, label]) => {
    const card = el("section", { className: "card", id: "s-" + key });
    card.append(el("h2", { textContent: `${label} (${brief[key].length})` }));
    brief[key].forEach((value, i) => {
      const row = el("div", { className: "item" });
      if (key === "deliverables") {
        const box = el("input", { type: "checkbox", checked: !!checked[i], ariaLabel: "Done" });
        box.onchange = () => { checked[i] = box.checked; changed(); };
        row.append(box);
      }
      const t = el("textarea", { value, rows: 1, ariaLabel: label });
      t.oninput = () => { brief[key][i] = t.value; grow(t); changed(); };
      const del = el("button", { textContent: "✕", className: "del", ariaLabel: "Remove item" });
      del.onclick = () => { brief[key].splice(i, 1); if (key === "deliverables") checked.splice(i, 1); changed(); render(); };
      row.append(t, del);
      card.append(row);
    });
    const add = el("button", { textContent: "+ Add item", className: "add" });
    add.onclick = () => { brief[key].push(""); changed(); render(); $("s-" + key).querySelector(".item:last-of-type textarea").focus(); };
    card.append(add);
    return card;
  }));
  document.querySelectorAll(".item textarea").forEach(grow);
}

function generate() {
  const text = $("request").value.trim();
  $("msg").textContent = "";
  if (text.split(/\s+/).filter(Boolean).length < 4) { $("msg").textContent = "Please paste a request of at least 4 words."; return; }
  if (brief && edited && !confirm("Replace the current brief? Your edits will be lost.")) return;
  brief = analyse(text); checked = []; edited = false;
  $("status").textContent = ""; $("fallback").hidden = true;
  render(); save();
  $("result").scrollIntoView({ behavior: "smooth" });
}

$("generate").onclick = generate;
$("sample").onclick = () => { $("request").value = SAMPLE; generate(); };
$("clear").onclick = () => {
  if (brief && edited && !confirm("Clear the request and brief?")) return;
  $("request").value = ""; $("msg").textContent = ""; brief = null; checked = []; edited = false; render(); save();
};
$("title").oninput = e => { brief.title = e.target.value; changed(); };
$("copy").onclick = async () => {
  const text = toText(brief, checked);
  try { await navigator.clipboard.writeText(text); $("status").textContent = "Copied!"; }
  catch (e) { const f = $("fallback"); f.hidden = false; f.value = text; f.select(); $("status").textContent = "Press Ctrl+C (or long-press) to copy."; }
};
$("download").onclick = () => {
  const a = el("a", { href: URL.createObjectURL(new Blob([toText(brief, checked)], { type: "text/plain" })), download: "brief.txt" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && s.brief) { brief = s.brief; checked = s.checked || []; edited = s.edited; $("request").value = s.request || ""; render(); }
} catch (e) {}
window.addEventListener("resize", () => document.querySelectorAll(".item textarea").forEach(grow));
})();
