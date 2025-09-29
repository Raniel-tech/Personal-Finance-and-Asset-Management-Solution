// ---- element refs ----
const txForm = document.getElementById("transaction-form");
const txList = document.getElementById("transaction-list");
const totalIncomeEl = document.getElementById("total-income");
const totalExpensesEl = document.getElementById("total-expenses");
const balanceEl = document.getElementById("balance");
const assetForm = document.getElementById("asset-form");
const assetList = document.getElementById("asset-list");
const budgetForm = document.getElementById("budget-form");
const budgetList = document.getElementById("budget-list");
const goalForm = document.getElementById("goal-form");
const goalList = document.getElementById("goal-list");

// ---- chart refs ----
const incomeExpensesCtx = document.getElementById("income-expenses-chart").getContext("2d");
const budgetCtx = document.getElementById("budget-chart").getContext("2d");
const goalsCtx = document.getElementById("goals-chart").getContext("2d");

let incomeExpensesChart, budgetChart, goalsChart;

// ---- helpers ----
function formatKES(n) {
  return "KES " + Number(n).toLocaleString();
}

// LocalStorage helpers
function getData(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}
function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ---- update budgets & goals ----
function updateBudgets(transactions, budgets) {
  budgets.forEach(b => {
    const spent = transactions
      .filter(t => t.type === "expense" && t.category === b.category)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    b.spent = spent;
  });
  saveData("budgets", budgets);
}

function updateGoals(transactions, goals) {
  goals.forEach(g => {
    const progress = transactions
      .filter(t => t.type === "income" && t.category === g.title)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    g.progress = progress;
  });
  saveData("goals", goals);
}

// ---- main load + render ----
function loadAll() {
  const transactions = getData("transactions");
  const budgets = getData("budgets");
  const assets = getData("assets");
  const goals = getData("goals");

  updateBudgets(transactions, budgets);
  updateGoals(transactions, goals);

  renderTransactions(transactions);
  renderBudgets(budgets);
  renderAssets(assets);
  renderGoals(goals);
  updateSummary(transactions);
  renderCharts(transactions, budgets, goals);
}

// ---- render functions ----
function renderTransactions(transactions) {
  txList.innerHTML = "";
  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
  transactions.forEach(t => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${t.category}</strong>
        <div class="tx-meta">${t.type} • ${t.date || ""}</div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <div class="amount ${t.type}">${t.type === "income" ? "+" : "-"}${formatKES(t.amount)}</div>
        <button class="btn small" data-id="${t.id}" data-delete>Delete</button>
      </div>
    `;
    li.querySelector("[data-delete]").addEventListener("click", () => {
      let allTransactions = getData("transactions");
      allTransactions = allTransactions.filter(tr => tr.id !== t.id);
      saveData("transactions", allTransactions);
      loadAll();
    });
    txList.appendChild(li);
  });
}

function renderBudgets(budgets) {
  budgetList.innerHTML = "";
  budgets.forEach(b => {
    const li = document.createElement("li");
    li.textContent = `${b.category}: ${formatKES(b.spent || 0)} / ${formatKES(b.limit)}`;
    if ((b.spent || 0) > b.limit) li.classList.add("budget-overspent");
    budgetList.appendChild(li);
  });
}

function renderAssets(assets) {
  assetList.innerHTML = "";
  assets.forEach(a => {
    const li = document.createElement("li");
    li.textContent = `${a.name} - ${formatKES(a.value)}`;
    assetList.appendChild(li);
  });
}

function renderGoals(goals) {
  goalList.innerHTML = "";
  goals.forEach(g => {
    const li = document.createElement("li");
    li.textContent = `${g.title}: ${formatKES(g.progress || 0)} / ${formatKES(g.target)}`;
    if ((g.progress || 0) >= g.target) li.classList.add("goal-completed");
    goalList.appendChild(li);
  });
}

function updateSummary(transactions) {
  const income = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Number(t.amount), 0);
  balanceEl.textContent = formatKES(income - expenses);
  totalIncomeEl.textContent = formatKES(income);
  totalExpensesEl.textContent = formatKES(expenses);
}

// ---- charts ----
function renderCharts(transactions, budgets, goals) {
  const totalIncome = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Number(t.amount), 0);

  if (incomeExpensesChart) incomeExpensesChart.destroy();
  incomeExpensesChart = new Chart(incomeExpensesCtx, {
    type: "doughnut",
    data: {
      labels: ["Income", "Expenses"],
      datasets: [{ data: [totalIncome, totalExpenses], backgroundColor: ["#4caf50", "#f44336"] }],
    },
    options: { responsive: true, plugins: { legend: { position: "bottom" } } },
  });

  if (budgetChart) budgetChart.destroy();
  budgetChart = new Chart(budgetCtx, {
    type: "bar",
    data: {
      labels: budgets.map(b => b.category),
      datasets: [{ label: "Spent / Limit", data: budgets.map(b => b.spent || 0), backgroundColor: "#2196f3" }],
    },
    options: { responsive: true },
  });

  if (goalsChart) goalsChart.destroy();
  goalsChart = new Chart(goalsCtx, {
    type: "bar",
    data: {
      labels: goals.map(g => g.title),
      datasets: [{ label: "Progress", data: goals.map(g => g.progress || 0), backgroundColor: "#ff9800" }],
    },
    options: { responsive: true },
  });
}

// ---- event listeners ----
txForm.addEventListener("submit", e => {
  e.preventDefault();
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const date = document.getElementById("date").value;
  if (!category || !date || isNaN(amount)) return alert("Please provide valid transaction details.");

  const transactions = getData("transactions");
  transactions.push({ id: Date.now(), type, category, amount, date });
  saveData("transactions", transactions);

  txForm.reset();
  loadAll();
});

assetForm.addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("asset-name").value.trim();
  const value = Number(document.getElementById("asset-value").value);
  if (!name || isNaN(value)) return alert("Please provide valid asset details.");

  const assets = getData("assets");
  assets.push({ id: Date.now(), name, value });
  saveData("assets", assets);

  assetForm.reset();
  loadAll();
});

budgetForm.addEventListener("submit", e => {
  e.preventDefault();
  const category = document.getElementById("budget-cat").value.trim();
  const limit = Number(document.getElementById("budget-limit").value);
  if (!category || isNaN(limit)) return alert("Please provide valid budget.");

  const budgets = getData("budgets");
  budgets.push({ id: Date.now(), category, limit, spent: 0 });
  saveData("budgets", budgets);

  budgetForm.reset();
  loadAll();
});

goalForm.addEventListener("submit", e => {
  e.preventDefault();
  const title = document.getElementById("goal-title").value.trim();
  const target = Number(document.getElementById("goal-target").value);
  if (!title || isNaN(target)) return alert("Please provide valid goal.");

  const goals = getData("goals");
  goals.push({ id: Date.now(), title, target, progress: 0 });
  saveData("goals", goals);

  goalForm.reset();
  loadAll();
});

// ---- init ----
loadAll();
