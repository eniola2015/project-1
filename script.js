// Transactions are stored locally in this browser, not on a server.
const $ = id => document.getElementById(id);
const incomeCats = ["Salary", "Business", "Gift", "Other Income"];
const expenseCats = ["Food", "Transportation", "Education", "Shopping", "Entertainment", "Electricity", "Internet", "Healthcare", "Others"];
const allCats = [...incomeCats, ...expenseCats];
const storageKey = "spendwise.transactions.v1";
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const month = today().slice(0,7);
const sample = [
  {id:"demo1",title:"Monthly salary",type:"Income",amount:150000,category:"Salary",date:month+"-01",description:"Fictional sample"},
  {id:"demo2",title:"Groceries",type:"Expense",amount:12500,category:"Food",date:month+"-02",description:"Fictional sample"},
  {id:"demo3",title:"Internet bill",type:"Expense",amount:8000,category:"Internet",date:month+"-03",description:"Fictional sample"},
  {id:"demo4",title:"Transport",type:"Expense",amount:4500,category:"Transportation",date:month+"-04",description:"Fictional sample"}
];
let storageOK = true;
function read(key, fallback) {
  try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
  catch { storageOK = false; return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { storageOK = false; notify("Browser storage unavailable. Changes may not persist."); }
}
let transactions = read(storageKey, sample);
if (!Array.isArray(transactions)) transactions = [];
let currency = read("spendwise.currency", "NGN");
if (!["NGN","USD","GBP","EUR"].includes(currency)) currency = "NGN";
let theme = read("spendwise.theme", "light");
let editing = null;
let noticeTimer;
function notify(message) {
  $("notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $("notice").textContent = "", 3500);
}
function persist() { write(storageKey, transactions); }
if (storageOK) { try { if (localStorage.getItem(storageKey) === null) persist(); } catch { storageOK = false; } }
function money(value) {
  return new Intl.NumberFormat("en", {style:"currency",currency}).format(value);
}
// Store money as entered to two decimal places; sum in cents to avoid rounding drift.
const cents = t => Math.round(t.amount * 100);
const total = items => items.reduce((sum,t) => sum + cents(t),0) / 100;
function options(select, values, first) {
  select.replaceChildren();
  if (first) select.add(new Option(first,""));
  values.forEach(v => select.add(new Option(v,v)));
}
function setCategories() {
  options($("category"), $("type").value === "Income" ? incomeCats : expenseCats);
}
function resetForm() {
  $("transactionForm").reset();
  editing = null;
  $("save").textContent = "Add Transaction";
  $("cancel").hidden = true;
  $("date").value = today();
  setCategories();
}
function render() {
  const incomes = transactions.filter(t => t.type === "Income");
  const expenses = transactions.filter(t => t.type === "Expense");
  const income = total(incomes), expense = total(expenses);
  $("income").textContent = money(income);
  $("expense").textContent = money(expense);
  $("balance").textContent = money(income-expense);
  $("count").textContent = transactions.length;
  const monthlyExpense = total(expenses.filter(t => t.date.startsWith(month)));
  $("summary").textContent = `This month: ${money(monthlyExpense)} spent · ${income ? (expense/income*100).toFixed(1)+"% of total income spent" : "No income recorded"}`;
  drawBar("comparison", [
    {label:"Income",value:income,kind:"income"},
    {label:"Expenses",value:expense,kind:"expense"}
  ]);
  drawBar("categories", expenseCats.map(c => ({
    label:c,value:total(expenses.filter(t => t.category === c)),kind:"expense"
  })).filter(x => x.value > 0));
  const months = [...new Set(expenses.map(t => t.date.slice(0,7)))].sort();
  drawBar("monthly", months.map(m => ({
    label:m,value:total(expenses.filter(t => t.date.startsWith(m))),kind:"expense"
  })));
  renderHistory();
}
function drawBar(id, items) {
  const container = $(id);
  container.replaceChildren();
  if (!items.length) { container.textContent = "No data yet."; return; }
  const max = Math.max(...items.map(i => i.value), 1);
  items.forEach(item => {
    const label = document.createElement("div");
    label.className = "chart-label";
    const name = document.createElement("span"), value = document.createElement("span");
    name.textContent = item.label; value.textContent = money(item.value);
    label.append(name,value);
    const track = document.createElement("div"), bar = document.createElement("div");
    track.className = "bar-track"; bar.className = "bar "+item.kind;
    bar.style.width = `${item.value/max*100}%`;
    track.append(bar); container.append(label,track);
  });
}
function filtered() {
  const q = $("search").value.trim().toLowerCase();
  const type = $("filterType").value, cat = $("filterCategory").value, date = $("filterDate").value;
  const result = transactions.filter(t => t.title.toLowerCase().includes(q)
    && (!type || t.type === type) && (!cat || t.category === cat) && (!date || t.date === date));
  const sort = $("sort").value;
  return result.sort((a,b) => sort === "high" ? b.amount-a.amount : sort === "low" ? a.amount-b.amount :
    sort === "old" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
}
function renderHistory() {
  const list = filtered();
  $("rows").replaceChildren();
  $("empty").hidden = list.length > 0;
  list.forEach(t => {
    const tr = document.createElement("tr");
    [t.title,t.type,t.category,money(t.amount),t.date].forEach((value,i) => {
      const td = document.createElement("td"); td.textContent = value;
      if (i === 3) td.className = t.type === "Income" ? "income" : "expense";
      tr.append(td);
    });
    const actions = document.createElement("td");
    const edit = document.createElement("button"), del = document.createElement("button");
    edit.textContent = "Edit"; del.textContent = "Delete"; del.className = "danger";
    edit.addEventListener("click", () => startEdit(t.id));
    del.addEventListener("click", () => remove(t.id));
    actions.append(edit,del); tr.append(actions); $("rows").append(tr);
  });
}
function startEdit(id) {
  const t = transactions.find(item => item.id === id);
  if (!t) return;
  editing = id;
  $("title").value = t.title; $("type").value = t.type; setCategories();
  $("category").value = t.category; $("amount").value = t.amount;
  $("date").value = t.date; $("description").value = t.description || "";
  $("save").textContent = "Save changes"; $("cancel").hidden = false;
  $("add").scrollIntoView({behavior:"smooth"}); $("title").focus({preventScroll:true});
}
function remove(id) {
  if (!confirm("Delete this transaction?")) return;
  transactions = transactions.filter(t => t.id !== id);
  if (editing === id) resetForm();
  persist(); render(); notify("Transaction deleted.");
}
$("type").addEventListener("change", setCategories);
$("cancel").addEventListener("click", resetForm);
$("transactionForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = $("title").value.trim(), amount = Number($("amount").value);
  if (!title || !Number.isFinite(amount) || amount <= 0 || amount > 1000000000000 || !/^\d{4}-\d{2}-\d{2}$/.test($("date").value)) {
    notify("Enter a title, valid date and positive amount."); return;
  }
  const item = {id:editing || crypto.randomUUID(),title,type:$("type").value,
    amount:Math.round(amount*100)/100,category:$("category").value,date:$("date").value,
    description:$("description").value.trim()};
  const wasEditing = editing !== null;
  if (wasEditing) transactions = transactions.map(t => t.id === editing ? item : t);
  else transactions.push(item);
  persist(); resetForm(); render();
  if (storageOK) notify(wasEditing ? "Transaction updated." : "Transaction added.");
});
options($("filterCategory"), allCats, "All categories");
["search","filterType","filterCategory","filterDate","sort"].forEach(id => $(id).addEventListener("input", renderHistory));
$("reset").addEventListener("click", () => {
  ["search","filterType","filterCategory","filterDate"].forEach(id => $(id).value = "");
  $("sort").value = "new"; renderHistory();
});
$("clear").addEventListener("click", () => {
  if (!confirm("Delete ALL transactions? This cannot be undone.")) return;
  transactions = []; persist(); resetForm(); render(); notify("All transactions cleared.");
});
$("currency").value = currency;
$("currency").addEventListener("change", () => {
  currency = $("currency").value; write("spendwise.currency",currency); render();
});
function applyTheme() {
  document.body.classList.toggle("dark",theme === "dark");
  $("theme").textContent = theme === "dark" ? "☀ Light mode" : "◐ Dark mode";
}
$("theme").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark"; write("spendwise.theme",theme); applyTheme();
});
$("export").addEventListener("click", () => {
  // Escape quotes and neutralize spreadsheet formulas in user-entered text.
  const cell = value => {
    let s = String(value ?? "");
    if (/^\s*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  };
  const lines = [["Title","Type","Category","Amount","Currency","Date","Description"],
    ...transactions.map(t => [t.title,t.type,t.category,t.amount,currency,t.date,t.description])];
  const blob = new Blob(["\ufeff"+lines.map(row => row.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = "transactions.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});
applyTheme(); resetForm(); render();
if (!storageOK) notify("Browser storage unavailable. Changes may not persist.");
