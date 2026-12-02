import { isAuthenticated, logout } from "./auth.js";

if (!isAuthenticated()) {
  window.location.replace("/ui/login.html");
} else {
  loadDashboard();
}

import { getExpenses, createExpense, renderExpenses, calculateSummary }
  from "./expenses.js";

import { renderCharts } from "./charts.js";
import { logout } from "./auth.js";

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR"
});

function showError(message) {
  const element = document.getElementById("errorMessage");
  element.textContent = message;
  element.classList.remove("d-none");
}

function clearError() {
  document.getElementById("errorMessage").classList.add("d-none");
}

async function loadDashboard() {
  clearError();

  try {
    const expenses = await getExpenses();

    renderExpenses(expenses);
    renderCharts(expenses);

    const summary = calculateSummary(expenses);

    document.getElementById("totalExpenses").textContent =
      currency.format(summary.total);

    document.getElementById("expenseCount").textContent =
      summary.count;

    document.getElementById("averageExpense").textContent =
      currency.format(summary.average);

  } catch (error) {
    showError(error.message);
  }
}

document.getElementById("refreshBtn")
  .addEventListener("click", loadDashboard);

document.getElementById("logoutBtn")
  .addEventListener("click", logout);

document.getElementById("expenseForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const form = event.currentTarget;
    const data = new FormData(form);

    const expense = {
      description: data.get("description"),
      amount: Number(data.get("amount")),
      category: data.get("category"),
      date: data.get("date")
    };

    try {
      await createExpense(expense);

      form.reset();

      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("expenseModal")
      ).hide();

      await loadDashboard();

    } catch (error) {
      showError(error.message);
    }
  });

document.getElementById("date").value =
  new Date().toISOString().slice(0, 10);
