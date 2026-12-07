import { isAuthenticated, logout, getCurrentUser } from "./auth.js";
import { getUserAccouts, getCurrentAccount, setCurrentAccount} from "./accounts.js";

if (!isAuthenticated()) {
  console.log("notauthenticated: app")
  window.location.replace("/ui/login.html");
} else {
  // Fetch account name
  const userId = getCurrentUser()
  const userAccounts = await getUserAccouts(userId)
  let currentAccount = setCurrentAccount(userAccounts[0]);
  document.getElementById("accountName").textContent = currentAccount.name
  document.getElementById("currencyCode").textContent = currentAccount.currency_code
  loadDashboard(getCurrentAccount());
}


import { getTransactions, createTransaction, renderTransactions, calculateSummary }
  from "./transactions.js";
import { renderFormCategories } from "./categories.js";

import { renderCharts } from "./charts.js";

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

async function loadDashboard(currentAccount) {
  clearError();

  try {
    const transactions = await getTransactions(currentAccount.id);

    renderTransactions(transactions);
    renderCharts(transactions);

    const summary = calculateSummary(transactions);

    document.getElementById("totalTransactions").textContent =
      currency.format(summary.total);

    document.getElementById("transactionCount").textContent =
      summary.count;

    document.getElementById("averageTransaction").textContent =
      currency.format(summary.average);

  } catch (error) {
    showError(error.message);
  }
}

document.getElementById("refreshBtn")
  .addEventListener("click", loadDashboard);

document.getElementById("logoutBtn")
  .addEventListener("click", logout);

// Fill categories
renderFormCategories()


document.getElementById("transactionForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const form = event.currentTarget;
    const data = new FormData(form);

    const transaction = {
      description: data.get("description"),
      amount: Number(data.get("amount")),
      category_id: data.get("category"),
      date: data.get("date"),
      account_id: getCurrentAccount().id
    };

    try {
      await createTransaction(transaction);

      form.reset();

      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("transactionModal")
      ).hide();

      await loadDashboard(getCurrentAccount());

    } catch (error) {
      showError(error.message);
    }
  });

document.getElementById("date").value =
  new Date().toISOString().slice(0, 10);
