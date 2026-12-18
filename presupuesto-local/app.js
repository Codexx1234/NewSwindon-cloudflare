const STORAGE_KEY = "presupuesto-local-v1";
const CATEGORIES = [
  { id: "food", label: "Comer fuera", icon: "◒", color: "#f3b562", tint: "#fff1db", defaultBudget: 180000 },
  { id: "home", label: "Hogar", icon: "⌂", color: "#8dbcb0", tint: "#e2f1eb", defaultBudget: 260000 },
  { id: "transport", label: "Transporte", icon: "↗", color: "#8daec0", tint: "#e3eff4", defaultBudget: 110000 },
  { id: "health", label: "Salud", icon: "+", color: "#d58b8c", tint: "#f8e5e3", defaultBudget: 90000 },
  { id: "leisure", label: "Ocio", icon: "✦", color: "#a99ac2", tint: "#eee9f5", defaultBudget: 120000 },
  { id: "shopping", label: "Compras", icon: "◇", color: "#8d9fc4", tint: "#e8edf7", defaultBudget: 100000 },
  { id: "other", label: "Otros", icon: "···", color: "#a5aa9d", tint: "#eef0eb", defaultBudget: 70000 },
];
const INCOME_CATEGORIES = [
  { id: "salary", label: "Sueldo", icon: "↗", color: "#8dbcb0", tint: "#e2f1eb" },
  { id: "freelance", label: "Freelance", icon: "✦", color: "#a99ac2", tint: "#eee9f5" },
  { id: "other-income", label: "Otros ingresos", icon: "+", color: "#f3b562", tint: "#fff1db" },
];
const ALL_CATEGORIES = [...CATEGORIES, ...INCOME_CATEGORIES];
let state = loadState();
let selectedMonth = monthKey(new Date());
let activeTypeFilter = "all";
let chartResizeObserver;

function monthKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function parseMonth(key) { const [year, month] = key.split("-").map(Number); return new Date(year, month - 1, 1); }
function shiftMonth(key, amount) { const d = parseMonth(key); d.setMonth(d.getMonth() + amount); return monthKey(d); }
function monthLabel(key) { return new Intl.DateTimeFormat("es-AR", { month: "short", year: "numeric" }).format(parseMonth(key)).replace(".", ""); }
function formatMoney(value, compact = false) {
  const number = Number(value) || 0;
  if (compact && Math.abs(number) >= 1000000) return `$ ${(number / 1000000).toFixed(1).replace(".", ",")} M`;
  if (compact && Math.abs(number) >= 1000) return `$ ${Math.round(number / 1000)} k`;
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(number).replace("ARS", "$");
}
function formatDate(value) { return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" }).format(new Date(`${value}T12:00:00`)).replace(".", ""); }
function getCategory(id) { return ALL_CATEGORIES.find((category) => category.id === id) || ALL_CATEGORIES.find((category) => category.id === "other"); }
function uid() { return `mv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
function todayISO() { return new Date().toISOString().slice(0, 10); }
function escapeHTML(value) { return String(value ?? "").replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]); }

function createSeedState() {
  const current = parseMonth(selectedMonth);
  const date = (day, offset = 0) => { const d = new Date(current); d.setMonth(d.getMonth() + offset); d.setDate(day); return d.toISOString().slice(0, 10); };
  return {
    transactions: [
      { id: uid(), type: "income", amount: 1250000, category: "salary", date: date(1), note: "Sueldo mensual", source: "Demo" },
      { id: uid(), type: "expense", amount: 46500, category: "food", date: date(3), note: "Cena con amigos", source: "Demo" },
      { id: uid(), type: "expense", amount: 38800, category: "transport", date: date(4), note: "Carga SUBE + taxi", source: "Demo" },
      { id: uid(), type: "expense", amount: 92000, category: "home", date: date(5), note: "Supermercado", source: "Demo" },
      { id: uid(), type: "expense", amount: 25000, category: "leisure", date: date(7), note: "Cine", source: "Demo" },
      { id: uid(), type: "expense", amount: 21000, category: "food", date: date(9), note: "Almuerzo de trabajo", source: "Demo" },
      { id: uid(), type: "expense", amount: 34000, category: "health", date: date(10), note: "Farmacia", source: "Demo" },
      { id: uid(), type: "income", amount: 150000, category: "freelance", date: date(11), note: "Proyecto web", source: "Demo" },
      { id: uid(), type: "expense", amount: 18400, category: "food", date: date(12), note: "Café y medialunas", source: "Demo" },
      { id: uid(), type: "expense", amount: 65000, category: "shopping", date: date(14), note: "Zapatillas", source: "Demo" },
      { id: uid(), type: "expense", amount: 48000, category: "home", date: date(16), note: "Limpieza", source: "Demo" },
      { id: uid(), type: "expense", amount: 29000, category: "leisure", date: date(19), note: "Streaming anual", source: "Demo" },
      { id: uid(), type: "expense", amount: 27000, category: "transport", date: date(22), note: "Nafta", source: "Demo" },
      { id: uid(), type: "expense", amount: 15000, category: "food", date: date(25), note: "Delivery", source: "Demo" },
      { id: uid(), type: "expense", amount: 22000, category: "other", date: date(26), note: "Regalo", source: "Demo" },
      { id: uid(), type: "income", amount: 120000, category: "other-income", date: date(28), note: "Venta de usado", source: "Demo" },
      { id: uid(), type: "expense", amount: 19500, category: "food", date: date(29), note: "Café", source: "Demo" },
      { id: uid(), type: "expense", amount: 27500, category: "food", date: date(30), note: "Salida del domingo", source: "Demo" },
      { id: uid(), type: "expense", amount: 72000, category: "home", date: date(28, -1), note: "Luz y gas", source: "Demo" },
      { id: uid(), type: "expense", amount: 64000, category: "food", date: date(18, -1), note: "Comidas del mes", source: "Demo" },
    ],
    budgets: Object.fromEntries(CATEGORIES.map((category) => [category.id, category.defaultBudget])),
    settings: { recommendations: true },
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...createSeedState(), ...parsed, settings: { ...createSeedState().settings, ...(parsed.settings || {}) } };
    }
  } catch (error) { console.warn("No se pudo leer el almacenamiento local", error); }
  const initial = createSeedState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}
function persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function monthTransactions(key = selectedMonth) { return state.transactions.filter((transaction) => transaction.date.startsWith(key)); }
function totals(key = selectedMonth) {
  return monthTransactions(key).reduce((result, transaction) => { result[transaction.type] += Number(transaction.amount); return result; }, { income: 0, expense: 0 });
}
function categoryTotals(key = selectedMonth) {
  return monthTransactions(key).filter((transaction) => transaction.type === "expense").reduce((result, transaction) => { result[transaction.category] = (result[transaction.category] || 0) + Number(transaction.amount); return result; }, {});
}
function budgetTotal() { return CATEGORIES.reduce((sum, category) => sum + Number(state.budgets[category.id] || 0), 0); }

function renderAll() {
  document.querySelector("#month-label").textContent = monthLabel(selectedMonth);
  document.querySelector("#budget-month-label").textContent = monthLabel(selectedMonth);
  document.querySelector("#dashboard-date").textContent = `Tu resumen de ${new Intl.DateTimeFormat("es-AR", { month: "long" }).format(parseMonth(selectedMonth))}`;
  document.querySelector("#transaction-date").value = todayISO();
  renderDashboard(); renderMovements(); renderBudgets(); renderCategoriesInSelects(); renderChart();
}
function renderDashboard() {
  const totalsForMonth = totals(); const balance = totalsForMonth.income - totalsForMonth.expense;
  document.querySelector("#balance-amount").textContent = formatMoney(balance);
  document.querySelector("#income-total").textContent = formatMoney(totalsForMonth.income);
  document.querySelector("#expense-total").textContent = formatMoney(totalsForMonth.expense);
  document.querySelector("#balance-caption").textContent = balance >= 0 ? "Disponible después de tus gastos" : "Tus gastos superan tus ingresos";
  const status = document.querySelector("#balance-status"); status.innerHTML = balance >= 0 ? '<span class="status-dot"></span> En control' : '<span class="status-dot" style="background:#f7b6a9"></span> Para revisar';
  const insight = buildInsights()[0] || "Agrega tu primer movimiento para empezar a ver tu historia.";
  document.querySelector("#hero-insight").textContent = insight;
  renderCategoryCards(); renderRecommendations();
}
function renderCategoryCards() {
  const totalsByCategory = categoryTotals();
  const sorted = CATEGORIES.map((category) => ({ ...category, spent: totalsByCategory[category.id] || 0, budget: Number(state.budgets[category.id] || 0) })).sort((a, b) => b.spent - a.spent).slice(0, 6);
  const maxShown = Math.max(...sorted.map((item) => item.spent), 1);
  document.querySelector("#category-list").innerHTML = sorted.map((category) => {
    const percent = category.budget ? Math.round((category.spent / category.budget) * 100) : 0;
    const width = category.budget ? Math.min(percent, 100) : Math.min(Math.round((category.spent / maxShown) * 100), 100);
    return `<article class="category-card"><div class="category-card-top"><div class="category-title"><span class="category-icon" style="background:${category.tint};color:${category.color}">${category.icon}</span><strong>${escapeHTML(category.label)}</strong></div><span class="category-amount">${formatMoney(category.spent, true)}</span></div><div class="category-card-bottom"><div class="progress-track"><span class="${percent > 100 ? "over" : ""}" style="width:${width}%"></span></div><span class="progress-percent">${category.budget ? `${percent}%` : "—"}</span></div></article>`;
  }).join("");
}
function buildInsights() {
  const totalsForMonth = totals(); const categorySpend = categoryTotals();
  const over = CATEGORIES.map((category) => ({ category, spent: categorySpend[category.id] || 0, budget: Number(state.budgets[category.id] || 0) })).filter((item) => item.budget > 0 && item.spent > item.budget).sort((a, b) => (b.spent / b.budget) - (a.spent / a.budget));
  const results = [];
  if (over[0]) { const pct = Math.round((over[0].spent / over[0].budget - 1) * 100); results.push(`${over[0].category.label} va un ${pct}% por encima del presupuesto. Podés ajustar el próximo fin de semana.`); }
  else if (totalsForMonth.income && totalsForMonth.expense / totalsForMonth.income > .7) results.push(`Tus gastos usan el ${Math.round((totalsForMonth.expense / totalsForMonth.income) * 100)}% de tus ingresos. Todavía podés recuperar margen.`);
  else if (totalsForMonth.income > totalsForMonth.expense) results.push(`Vas guardando ${formatMoney(totalsForMonth.income - totalsForMonth.expense, true)} de margen este mes. Buen ritmo.`);
  else if (!monthTransactions().length) results.push("Agrega tu primer movimiento para empezar a ver tu historia.");
  const largest = CATEGORIES.map((category) => ({ category, spent: categorySpend[category.id] || 0 })).sort((a, b) => b.spent - a.spent)[0];
  if (largest?.spent && results.length < 3) results.push(`${largest.category.label} es tu mayor categoría este mes, con ${formatMoney(largest.spent)} acumulados.`);
  return results;
}
function renderRecommendations() {
  const container = document.querySelector("#recommendations-list");
  if (!state.settings.recommendations) { container.innerHTML = '<div class="recommendation-card"><div class="recommendation-badge">·</div><div><h3>Recomendaciones pausadas</h3><p>Podés activarlas en Ajustes. Todo el análisis se hace localmente.</p></div></div>'; return; }
  const categorySpend = categoryTotals(); const totalsForMonth = totals(); const recs = [];
  const over = CATEGORIES.map((category) => ({ ...category, spent: categorySpend[category.id] || 0, budget: Number(state.budgets[category.id] || 0) })).filter((item) => item.budget && item.spent > item.budget).sort((a, b) => (b.spent / b.budget) - (a.spent / a.budget));
  if (over[0]) { const pct = Math.round((over[0].spent / over[0].budget - 1) * 100); recs.push({ icon: "↘", title: `Revisá ${over[0].category.label.toLowerCase()}`, text: `Está ${pct}% por encima de su límite. Un tope de ${formatMoney(Math.round(over[0].budget / 4))} por semana puede ayudarte.` }); }
  const savings = totalsForMonth.income - totalsForMonth.expense;
  if (savings > 0) recs.push({ icon: "✦", title: "Tu margen está vivo", text: `Después de tus gastos quedan ${formatMoney(savings, true)}. Separar una parte ahora evita que desaparezca sin darte cuenta.` });
  const noBudget = CATEGORIES.find((category) => !Number(state.budgets[category.id]));
  if (noBudget) recs.push({ icon: "+", title: "Completá tu mapa", text: `Todavía no hay límite para ${noBudget.label.toLowerCase()}. Definirlo hace más útil tu balance.` });
  if (!recs.length) recs.push({ icon: "✓", title: "Buen equilibrio", text: "Tus categorías están dentro de sus límites. Seguí registrando para que las recomendaciones mejoren." });
  container.innerHTML = recs.slice(0, 3).map((recommendation) => `<article class="recommendation-card"><div class="recommendation-badge">${recommendation.icon}</div><div><h3>${recommendation.title}</h3><p>${recommendation.text}</p></div></article>`).join("");
}
function renderMovements() {
  const categoryFilter = document.querySelector("#category-filter").value || "all";
  const movements = monthTransactions().filter((transaction) => (activeTypeFilter === "all" || transaction.type === activeTypeFilter) && (categoryFilter === "all" || transaction.category === categoryFilter)).sort((a, b) => b.date.localeCompare(a.date));
  document.querySelector("#movement-list").innerHTML = movements.map((transaction) => {
    const category = getCategory(transaction.category); const sign = transaction.type === "income" ? "+" : "−";
    return `<article class="movement-item"><span class="movement-icon" style="background:${category.tint};color:${category.color}">${category.icon}</span><div class="movement-copy"><strong>${escapeHTML(transaction.note || category.label)}</strong><small>${escapeHTML(category.label)} · ${formatDate(transaction.date)}</small></div><div class="movement-amount ${transaction.type}">${sign} ${formatMoney(transaction.amount, true)}<span class="movement-source">${escapeHTML(transaction.source || "Local")}</span></div></article>`;
  }).join("");
  const empty = document.querySelector("#movement-empty"); empty.hidden = movements.length > 0; document.querySelector("#movement-list").hidden = movements.length === 0;
}
function renderBudgets() {
  const spent = categoryTotals(); const totalBudget = budgetTotal(); const totalSpent = totals().expense; const remaining = totalBudget - totalSpent;
  document.querySelector("#budget-total").textContent = formatMoney(totalBudget);
  document.querySelector("#budget-remaining").textContent = formatMoney(remaining);
  document.querySelector("#budget-remaining").style.color = remaining < 0 ? "var(--red)" : "var(--teal-2)";
  document.querySelector("#budget-summary-progress").style.width = `${totalBudget ? Math.min((totalSpent / totalBudget) * 100, 100) : 0}%`;
  document.querySelector("#budget-list").innerHTML = CATEGORIES.map((category) => {
    const budget = Number(state.budgets[category.id] || 0); const spentAmount = spent[category.id] || 0; const percent = budget ? Math.round((spentAmount / budget) * 100) : 0;
    return `<article class="budget-item"><div class="budget-item-head"><div class="budget-item-name"><span class="category-icon" style="background:${category.tint};color:${category.color}">${category.icon}</span><div><strong>${category.label}</strong><small>${percent > 100 ? `Excedido por ${formatMoney(spentAmount - budget, true)}` : `${formatMoney(Math.max(budget - spentAmount, 0), true)} disponibles`}</small></div></div><div class="budget-amounts"><strong>${formatMoney(spentAmount, true)}</strong><small> de ${formatMoney(budget, true)}</small></div></div><div class="progress-track"><span class="${percent > 100 ? "over" : ""}" style="width:${Math.min(percent, 100)}%"></span></div></article>`;
  }).join("");
}
function renderCategoriesInSelects() {
  const select = document.querySelector("#transaction-category"); const type = document.querySelector("input[name=transaction-type]:checked")?.value || "expense";
  const options = type === "income" ? INCOME_CATEGORIES : CATEGORIES;
  select.innerHTML = options.map((category) => `<option value="${category.id}">${category.icon} ${category.label}</option>`).join("");
  const filter = document.querySelector("#category-filter"); const current = filter.value || "all";
  filter.innerHTML = `<option value="all">Categorías</option>${CATEGORIES.map((category) => `<option value="${category.id}">${category.label}</option>`).join("")}`; filter.value = CATEGORIES.some((category) => category.id === current) ? current : "all";
}
function renderBudgetForm() {
  document.querySelector("#budget-form-fields").innerHTML = CATEGORIES.map((category) => `<label class="budget-form-row"><span><strong>${category.icon} ${category.label}</strong><small>Límite mensual en ARS</small></span><input class="field-input" type="number" min="0" step="1000" data-budget-category="${category.id}" value="${Number(state.budgets[category.id] || 0)}" /></label>`).join("");
}

function renderChart() {
  const canvas = document.querySelector("#trend-chart"); const wrapperWidth = canvas.parentElement.clientWidth - 28; const ratio = window.devicePixelRatio || 1; const height = 210;
  canvas.width = Math.max(wrapperWidth, 280) * ratio; canvas.height = height * ratio; canvas.style.height = `${height}px`; const context = canvas.getContext("2d"); context.scale(ratio, ratio);
  const width = Math.max(wrapperWidth, 280); const months = Array.from({ length: 6 }, (_, index) => shiftMonth(selectedMonth, index - 5)); const values = months.map((month) => totals(month)); const max = Math.max(...values.flatMap((item) => [item.income, item.expense]), 1); const pad = { left: 8, right: 8, top: 20, bottom: 30 }; const chartWidth = width - pad.left - pad.right; const chartHeight = height - pad.top - pad.bottom; const slot = chartWidth / months.length;
  context.clearRect(0, 0, width, height); context.font = "10px Inter, sans-serif"; context.textAlign = "center"; context.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const y = pad.top + (chartHeight / 3) * i; context.strokeStyle = "#e9efeb"; context.beginPath(); context.moveTo(pad.left, y); context.lineTo(width - pad.right, y); context.stroke(); }
  values.forEach((item, index) => { const x = pad.left + slot * index + slot / 2; const barWidth = Math.min(18, slot * .22); const expenseHeight = (item.expense / max) * chartHeight; const incomeHeight = (item.income / max) * chartHeight; context.fillStyle = "#f3b562"; roundRect(context, x - barWidth - 2, pad.top + chartHeight - expenseHeight, barWidth, expenseHeight, 4); context.fillStyle = "#12616a"; roundRect(context, x + 2, pad.top + chartHeight - incomeHeight, barWidth, incomeHeight, 4); context.fillStyle = "#8b9793"; context.fillText(new Intl.DateTimeFormat("es-AR", { month: "short" }).format(parseMonth(months[index])).replace(".", ""), x, height - 9); });
  const current = values[5]; const previous = values[4]; const change = previous.expense ? Math.round(((current.expense - previous.expense) / previous.expense) * 100) : 0; document.querySelector("#trend-change").textContent = change === 0 ? "Sin cambio vs. mes anterior" : `${change > 0 ? "↑" : "↓"} ${Math.abs(change)}% en gastos vs. mes anterior`; document.querySelector("#trend-change").style.color = change > 0 ? "var(--red)" : "var(--teal-2)";
}
function roundRect(context, x, y, width, height, radius) { if (height <= 0) return; const r = Math.min(radius, width / 2, height / 2); context.beginPath(); context.moveTo(x + r, y); context.arcTo(x + width, y, x + width, y + height, r); context.arcTo(x + width, y + height, x, y + height, r); context.arcTo(x, y + height, x, y, r); context.arcTo(x, y, x + width, y, r); context.closePath(); context.fill(); }

function openModal(id) { const modal = document.querySelector(`#${id}`); modal.hidden = false; document.body.style.overflow = "hidden"; if (id === "budget-modal") renderBudgetForm(); }
function closeModals() { document.querySelectorAll(".modal-backdrop").forEach((modal) => { modal.hidden = true; }); document.body.style.overflow = ""; }
function showToast(message) { const toast = document.querySelector("#toast"); toast.textContent = message; toast.classList.add("show"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2800); }
function navigate(view) { document.querySelectorAll(".view").forEach((item) => item.classList.toggle("active", item.id === `view-${view}`)); document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.nav === view)); window.scrollTo({ top: 0, behavior: "smooth" }); }

function parseCSV(text) {
  const rows = []; let row = []; let cell = ""; let quoted = false;
  for (let index = 0; index < text.length; index++) { const char = text[index]; const next = text[index + 1]; if (char === '"' && quoted && next === '"') { cell += '"'; index++; } else if (char === '"') quoted = !quoted; else if ((char === "," || char === ";" || char === "\t") && !quoted) { row.push(cell.trim()); cell = ""; } else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && next === "\n") index++; row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ""; } else cell += char; }
  if (cell || row.length) { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); }
  return rows;
}
function normalizeMoney(value) { let raw = String(value).trim().replace(/[^0-9,.-]/g, ""); if (raw.includes(",") && raw.includes(".")) raw = raw.replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", "."); else if (raw.includes(",")) raw = raw.replace(",", "."); const result = Number(raw); return Number.isFinite(result) ? Math.abs(result) : 0; }
function normalizeDate(value) { const raw = String(value).trim(); if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw; const parts = raw.split(/[\/.\-]/).map(Number); if (parts.length === 3) { const [first, second, third] = parts; if (first > 1900) return `${first}-${String(second).padStart(2, "0")}-${String(third).padStart(2, "0")}`; return `${third < 100 ? 2000 + third : third}-${String(second).padStart(2, "0")}-${String(first).padStart(2, "0")}`; } return todayISO(); }
function normalizeType(value) { return /ingreso|income|credit|depósito|deposit|sueldo|salary|cobro/i.test(String(value)) ? "income" : "expense"; }
function normalizeCategory(value, type) { const raw = String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); const list = type === "income" ? INCOME_CATEGORIES : CATEGORIES; const found = list.find((category) => raw.includes(category.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")) || raw === category.id); return found?.id || (type === "income" ? "other-income" : "other"); }
function importCSV(text) { const rows = parseCSV(text); if (rows.length < 2) throw new Error("El archivo no tiene filas de movimientos."); const headers = rows[0].map((header) => header.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")); const findIndex = (names) => headers.findIndex((header) => names.some((name) => header.includes(name))); const dateIndex = findIndex(["fecha", "date", "timestamp"]); const typeIndex = findIndex(["tipo", "type", "movimiento"]); const categoryIndex = findIndex(["categoria", "category", "rubro"]); const amountIndex = findIndex(["monto", "amount", "importe", "valor"]); const noteIndex = findIndex(["nota", "note", "descripcion", "description", "detalle"]); const sourceIndex = findIndex(["origen", "source", "fuente"]); if (amountIndex < 0) throw new Error("No encontramos una columna de monto o importe."); const imported = []; rows.slice(1).forEach((row) => { const amount = normalizeMoney(row[amountIndex]); if (!amount) return; const type = typeIndex >= 0 ? normalizeType(row[typeIndex]) : "expense"; imported.push({ id: uid(), type, amount, category: categoryIndex >= 0 ? normalizeCategory(row[categoryIndex], type) : type === "income" ? "other-income" : "other", date: dateIndex >= 0 ? normalizeDate(row[dateIndex]) : todayISO(), note: noteIndex >= 0 ? row[noteIndex] || "Importado desde CSV" : "Importado desde CSV", source: sourceIndex >= 0 ? row[sourceIndex] || "CSV" : "CSV / Ripio" }); }); if (!imported.length) throw new Error("No encontramos movimientos válidos en el CSV."); state.transactions.push(...imported); persist(); renderAll(); return imported.length; }
function exportCSV() { const header = ["fecha", "tipo", "categoria", "monto", "nota", "origen"]; const rows = state.transactions.map((transaction) => [transaction.date, transaction.type === "income" ? "ingreso" : "gasto", getCategory(transaction.category).label, transaction.amount, transaction.note || "", transaction.source || "Local"]); const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n"); const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `presupuesto-local-${selectedMonth}.csv`; link.click(); URL.revokeObjectURL(url); showToast("CSV descargado correctamente"); }

function initEvents() {
  document.querySelectorAll("[data-nav]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.nav)));
  document.querySelectorAll("[data-navigate]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.navigate)));
  document.querySelectorAll("[data-open-transaction]").forEach((button) => button.addEventListener("click", () => openModal("transaction-modal")));
  document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModals));
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => backdrop.addEventListener("click", (event) => { if (event.target === backdrop) closeModals(); }));
  document.querySelector("#privacy-button").addEventListener("click", () => openModal("privacy-modal"));
  document.querySelector("#month-picker").addEventListener("click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderAll(); showToast(`Mostrando ${monthLabel(selectedMonth)}`); });
  document.querySelector("#budget-month-picker").addEventListener("click", () => { selectedMonth = shiftMonth(selectedMonth, 1); renderAll(); showToast(`Mostrando ${monthLabel(selectedMonth)}`); });
  document.querySelectorAll("input[name=transaction-type]").forEach((input) => input.addEventListener("change", renderCategoriesInSelects));
  document.querySelector("#transaction-form").addEventListener("submit", (event) => { event.preventDefault(); const type = document.querySelector("input[name=transaction-type]:checked").value; const transaction = { id: uid(), type, amount: normalizeMoney(document.querySelector("#transaction-amount").value), category: document.querySelector("#transaction-category").value, date: document.querySelector("#transaction-date").value, note: document.querySelector("#transaction-note").value.trim() || (type === "income" ? "Ingreso registrado" : "Gasto registrado"), source: "Local" }; if (!transaction.amount || !transaction.date) return; state.transactions.push(transaction); persist(); event.target.reset(); document.querySelector("#transaction-date").value = todayISO(); closeModals(); renderAll(); showToast("Movimiento guardado en tu dispositivo"); });
  document.querySelector("#edit-budgets").addEventListener("click", () => openModal("budget-modal"));
  document.querySelector("#budget-form").addEventListener("submit", (event) => { event.preventDefault(); document.querySelectorAll("[data-budget-category]").forEach((input) => { state.budgets[input.dataset.budgetCategory] = normalizeMoney(input.value); }); persist(); closeModals(); renderAll(); showToast("Presupuestos actualizados"); });
  document.querySelectorAll("[data-filter-type]").forEach((button) => button.addEventListener("click", () => { activeTypeFilter = button.dataset.filterType; document.querySelectorAll("[data-filter-type]").forEach((item) => item.classList.toggle("active", item === button)); renderMovements(); }));
  document.querySelector("#category-filter").addEventListener("change", renderMovements);
  document.querySelector("#export-csv").addEventListener("click", exportCSV);
  document.querySelector("#import-csv").addEventListener("click", () => document.querySelector("#csv-file").click());
  document.querySelector("#csv-file").addEventListener("change", async (event) => { const file = event.target.files[0]; if (!file) return; try { const count = importCSV(await file.text()); showToast(`${count} movimientos importados`); } catch (error) { showToast(error.message || "No se pudo importar el CSV"); } event.target.value = ""; });
  document.querySelector("#ripio-connect").addEventListener("click", () => showToast("Ripio listo para importar por CSV; la API se conectará desde Cloud"));
  document.querySelector("#recommendations-toggle").addEventListener("change", (event) => { state.settings.recommendations = event.target.checked; persist(); renderRecommendations(); });
  document.querySelector("#reset-data").addEventListener("click", () => { if (window.confirm("¿Restablecer los datos de demo? Se perderán tus movimientos locales.")) { state = createSeedState(); persist(); renderAll(); showToast("Datos de demo restaurados"); } });
  chartResizeObserver = new ResizeObserver(renderChart); chartResizeObserver.observe(document.querySelector(".chart-card"));
}

renderAll(); initEvents();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
