import { isAuthenticated, logout, getCurrentUser, fetchCurrentUser }
  from "./auth.js";
import { getUserAccouts, createAccount, getCurrentAccount, setCurrentAccount }
  from "./accounts.js";
import { LOGIN_PAGE } from "./constants.js";

if (!isAuthenticated()) {
  window.location.replace(LOGIN_PAGE);
} else {
  const userId = getCurrentUser();
  const userAccounts = await getUserAccouts(userId);

  if (Array.isArray(userAccounts) && userAccounts.length > 0) {
    const currentAccount = setCurrentAccount(userAccounts[0]);
    showDashboard();
    document.getElementById("accountName").textContent = currentAccount.name;
    document.getElementById("currencyCode").textContent = currentAccount.currency_code;
    await loadDashboard();
  } else {
    showEmptyState();
    document.getElementById("accountName").textContent = "--";
  }
}


import { getTransactions, createTransaction, renderTransactions, calculateSummary }
  from "./transactions.js";
import { renderFormCategories } from "./categories.js";

import { renderCharts } from "./charts.js";

function showError(message) {
  const element = document.getElementById("errorMessage");
  element.textContent = message;
  element.classList.remove("d-none");
}

function clearError() {
  document.getElementById("errorMessage").classList.add("d-none");
}

function showDashboard() {
  document.getElementById("emptyState")?.classList.add("d-none");
  document.getElementById("dashboardContent")?.classList.remove("d-none");
}

function showEmptyState() {
  document.getElementById("dashboardContent")?.classList.add("d-none");
  document.getElementById("emptyState")?.classList.remove("d-none");
}

async function loadDashboard() {
  clearError();

  const currentAccount = await getCurrentAccount()
  const currency = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currentAccount.currency_code
  });

  try {
    const transactions = await getTransactions(currentAccount.id);

    renderTransactions(transactions);
    renderCharts(transactions);

    const summary = await calculateSummary(transactions);

    // make it coloured based on the Number
    // negative red
    // positive green
    // income green
    // volume black
    document.getElementById("totalBalance").textContent =
      currency.format(summary.balance);

    document.getElementById("totalIncome").textContent =
      currency.format(summary.income);

    document.getElementById("transactionVolume").textContent =
      currency.format(summary.volume);

  } catch (error) {
    showError(error.message);
  }
}

document.getElementById("refreshBtn")
  .addEventListener("click", loadDashboard);

document.getElementById("logoutBtn")
  .addEventListener("click", logout);

async function loadUserEmail() {
  const element = document.getElementById("userEmail");
  if (!element) return;

  try {
    const user = await fetchCurrentUser();
    element.textContent = user?.email || "Account";
  } catch {
    element.textContent = "Account";
  }
}

loadUserEmail();

document.getElementById("accountForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const button = document.getElementById("createAccountButton");
    const error = document.getElementById("accountError");

    if (button.disabled) return;

    error.textContent = "";
    error.classList.add("d-none");
    button.disabled = true;
    button.textContent = "Creating...";

    const data = new FormData(form);
    const description = data.get("description").trim();

    const payload = {
      name: data.get("name").trim(),
      currency_code: data.get("currency_code"),
      description: description || null
    };

    try {
      const account = await createAccount(payload);

      setCurrentAccount(account);
      form.reset();

      showDashboard();
      document.getElementById("accountName").textContent = account.name;
      document.getElementById("currencyCode").textContent = account.currency_code;

      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("accountModal")
      ).hide();
    } catch (err) {
      error.textContent = err.message || "Unable to create account.";
      error.classList.remove("d-none");
      return;
    } finally {
      button.disabled = false;
      button.textContent = "Create account";
    }

    await loadDashboard();
  });

const transactionModal = document.getElementById("transactionModal");
let transactionMode = "expense";

transactionModal.addEventListener("show.bs.modal", (event) => {
  const mode = event.relatedTarget?.dataset.transactionMode;

  if (mode === "expense" || mode === "income") {
    transactionMode = mode;
  }

  document.getElementById("transactionModalLabel").textContent =
    transactionMode === "income" ? "Add income" : "Add expense";

  renderFormCategories(transactionMode)
    .catch((error) => showError(error.message));
});

transactionModal.addEventListener("hidden.bs.modal", () => {
  document.getElementById("transactionForm").reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
});

// Fill categories
renderFormCategories("expense")


document.getElementById("transactionForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const form = event.currentTarget;
    const data = new FormData(form);

    const currentAccount = getCurrentAccount();

    if (!currentAccount) {
      showError("Create an account before adding a transaction.");
      return;
    }

    const transaction = {
      description: data.get("description"),
      amount: Number(data.get("amount")),
      category_id: data.get("category"),
      date: data.get("date"),
      account_id: currentAccount.id
    };

    try {
      await createTransaction(transaction);

      form.reset();

      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("transactionModal")
      ).hide();

      await loadDashboard();

    } catch (error) {
      showError(error.message);
    }
  });

document.getElementById("date").value =
  new Date().toISOString().slice(0, 10);
