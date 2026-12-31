import { isAuthenticated, logout, getCurrentUser }
  from "./auth.js";
import {
  getUserAccounts,
  createAccount,
  getCurrentAccount,
  setCurrentAccount,
  clearCurrentAccount,
  isOwnedByUser
} from "./accounts.js";
import { ACCOUNTS_PAGE, PROFILE_PAGE, LOGIN_PAGE } from "./constants.js";
import { loadUserEmail, renderRoleBadge } from "./ui.js";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  isOwnTransaction,
  renderTransactions,
  calculateSummary
} from "./transactions.js";
import { getCategoryById, renderFormCategories } from "./categories.js";
import { renderCharts } from "./charts.js";

const manageAccountsLink = document.getElementById("manageAccountsLink");
if (manageAccountsLink) {
  manageAccountsLink.href = ACCOUNTS_PAGE;
}

const profileLink = document.getElementById("profileLink");
if (profileLink) {
  profileLink.href = PROFILE_PAGE;
}

const accountSwitcher = document.getElementById("accountSwitcher");

let userAccounts = [];
let dashboardRequestId = 0;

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

function isSharedAccount(account) {
  const memberCount = Number(account?.member_count);
  return Number.isFinite(memberCount) && memberCount > 1;
}

function updateAccountRoleIndicators(account) {
  const dashboardBadge = document.getElementById("accountRoleBadge");
  const transactionName = document.getElementById("transactionAccountName");
  const transactionBadge = document.getElementById("transactionRoleBadge");
  const transactionNote = document.getElementById("transactionSharedNote");

  if (!account) {
    renderRoleBadge(dashboardBadge, null);
    renderRoleBadge(transactionBadge, null);
    transactionNote?.classList.add("d-none");
    if (transactionName) transactionName.textContent = "—";
    return;
  }

  const ownership = isOwnedByUser(account, getCurrentUser());

  renderRoleBadge(dashboardBadge, ownership);
  renderRoleBadge(transactionBadge, ownership);

  if (transactionName) {
    transactionName.textContent = account.name;
  }

  transactionNote?.classList.toggle("d-none", !isSharedAccount(account));
}

function renderAccountSwitcher(accounts, selectedId) {
  accountSwitcher.replaceChildren();

  const currentUserId = getCurrentUser();

  for (const account of accounts) {
    const option = document.createElement("option");
    const memberLabel =
      isOwnedByUser(account, currentUserId) === false ? " — Member" : "";

    option.value = String(account.id);
    option.textContent =
      `${account.name} (${account.currency_code})${memberLabel}`;
    option.selected = String(account.id) === String(selectedId);
    accountSwitcher.appendChild(option);
  }

  const hasAccounts = accounts.length > 0;
  accountSwitcher.disabled = !hasAccounts;
  accountSwitcher.classList.toggle("d-none", !hasAccounts);
}

function updateAccountHeader(account) {
  accountSwitcher.value = String(account.id);
  document.getElementById("currencyCode").textContent = account.currency_code;
  updateAccountRoleIndicators(account);
}

function setDashboardLoading() {
  document.getElementById("totalBalance").textContent = "—";
  document.getElementById("totalIncome").textContent = "—";
  document.getElementById("transactionVolume").textContent = "—";

  const table = document.getElementById("transactionsTable");
  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.colSpan = 5;
  cell.className = "text-muted";
  cell.textContent = "Loading…";
  row.appendChild(cell);
  table.replaceChildren(row);
}

async function loadDashboard() {
  const currentAccount = getCurrentAccount();

  if (!currentAccount) {
    return;
  }

  const requestId = ++dashboardRequestId;
  const isStale = () => requestId !== dashboardRequestId;

  clearError();
  setDashboardLoading();

  const currency = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currentAccount.currency_code
  });

  try {
    const transactions = await getTransactions(currentAccount.id);
    if (isStale()) return;

    await renderTransactions(transactions, isStale, {
      onEdit: openEditTransaction,
      onDelete: confirmDeleteTransaction
    });
    if (isStale()) return;

    await renderCharts(transactions, isStale);
    if (isStale()) return;

    const summary = await calculateSummary(transactions);
    if (isStale()) return;

    document.getElementById("totalBalance").textContent =
      currency.format(summary.balance);

    document.getElementById("totalIncome").textContent =
      currency.format(summary.income);

    document.getElementById("transactionVolume").textContent =
      currency.format(summary.volume);
  } catch (error) {
    if (isStale()) return;
    showError(error.message || "Unable to load dashboard.");
  }
}

async function initialize() {
  if (!isAuthenticated()) {
    window.location.replace(LOGIN_PAGE);
    return;
  }

  loadUserEmail();
  renderFormCategories("expense");

  const userId = getCurrentUser();
  const accounts = await getUserAccounts(userId);
  userAccounts = Array.isArray(accounts) ? accounts : [];

  if (userAccounts.length === 0) {
    clearCurrentAccount();
    renderAccountSwitcher([], null);
    updateAccountRoleIndicators(null);
    document.getElementById("currencyCode").textContent = "";
    showEmptyState();
    return;
  }

  const storedAccount = getCurrentAccount();
  const selectedAccount =
    userAccounts.find(
      (account) => String(account.id) === String(storedAccount?.id)
    ) ?? userAccounts[0];

  setCurrentAccount(selectedAccount);
  renderAccountSwitcher(userAccounts, selectedAccount.id);
  updateAccountHeader(selectedAccount);
  showDashboard();
  await loadDashboard();
}

accountSwitcher.addEventListener("change", async () => {
  const selectedAccount = userAccounts.find(
    (account) => String(account.id) === accountSwitcher.value
  );

  if (!selectedAccount) return;

  setCurrentAccount(selectedAccount);
  updateAccountHeader(selectedAccount);
  await loadDashboard();
});

document.getElementById("refreshBtn")
  .addEventListener("click", loadDashboard);

document.getElementById("logoutBtn")
  .addEventListener("click", logout);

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
      const createdAccount = await createAccount(payload);
      const account = {
        ...createdAccount,
        owner: createdAccount.owner ?? getCurrentUser(),
        member_count: createdAccount.member_count ?? 1
      };

      userAccounts = [
        ...userAccounts.filter(
          (existing) => String(existing.id) !== String(account.id)
        ),
        account
      ];

      setCurrentAccount(account);
      form.reset();

      renderAccountSwitcher(userAccounts, account.id);
      updateAccountHeader(account);

      showDashboard();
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
const transactionForm = document.getElementById("transactionForm");
const transactionModalLabel = document.getElementById("transactionModalLabel");
const transactionSubmitButton = document.getElementById("transactionSubmitButton");
const transactionContextPrefix = document.getElementById("transactionContextPrefix");

let transactionMode = "expense";
let editingTransaction = null;

function resetTransactionModalState() {
  transactionForm.reset();
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
  editingTransaction = null;
  transactionMode = "expense";
  transactionModalLabel.textContent = "Add transaction";
  transactionSubmitButton.textContent = "Save transaction";
  if (transactionContextPrefix) {
    transactionContextPrefix.textContent = "Adding to";
  }
}

function openEditTransaction(transaction) {
  if (!isOwnTransaction(transaction)) return;

  editingTransaction = transaction;
  bootstrap.Modal.getOrCreateInstance(transactionModal).show();
}

async function confirmDeleteTransaction(transaction) {
  if (!isOwnTransaction(transaction)) return;

  const description = transaction.description?.trim();
  const message = description
    ? `Delete transaction "${description}"? This cannot be undone.`
    : "Delete this transaction? This cannot be undone.";

  if (!window.confirm(message)) return;

  try {
    clearError();
    await deleteTransaction(transaction.id);
    await loadDashboard();
  } catch (error) {
    showError(error.message || "Unable to delete transaction.");
  }
}

async function prepareEditTransaction(transaction) {
  transactionModalLabel.textContent = "Edit transaction";
  transactionSubmitButton.textContent = "Save changes";

  document.getElementById("description").value = transaction.description ?? "";
  document.getElementById("amount").value = transaction.amount ?? "";
  document.getElementById("date").value = transaction.date ?? "";

  let mode = "expense";

  try {
    const category = await getCategoryById(transaction.category_id);
    if (editingTransaction !== transaction) return;
    mode = category.is_expense ? "expense" : "income";
  } catch (error) {
    if (editingTransaction !== transaction) return;
    showError(error.message || "Unable to load transaction category.");
  }

  transactionMode = mode;

  try {
    await renderFormCategories(mode);
  } catch (error) {
    if (editingTransaction !== transaction) return;
    showError(error.message || "Unable to load categories.");
    return;
  }

  if (editingTransaction !== transaction) return;
  document.getElementById("category").value = String(transaction.category_id);
}

transactionModal.addEventListener("show.bs.modal", (event) => {
  updateAccountRoleIndicators(getCurrentAccount());

  const editTransaction = editingTransaction && !event.relatedTarget
    ? editingTransaction
    : null;

  if (transactionContextPrefix) {
    transactionContextPrefix.textContent = editTransaction
      ? "Editing in"
      : "Adding to";
  }

  if (editTransaction) {
    prepareEditTransaction(editTransaction)
      .catch((error) => showError(error.message || "Unable to load transaction."));
    return;
  }

  editingTransaction = null;
  const mode = event.relatedTarget?.dataset.transactionMode;

  if (mode === "expense" || mode === "income") {
    transactionMode = mode;
  }

  transactionModalLabel.textContent =
    transactionMode === "income" ? "Add income" : "Add expense";
  transactionSubmitButton.textContent = "Save transaction";

  renderFormCategories(transactionMode)
    .catch((error) => showError(error.message));
});

transactionModal.addEventListener("hidden.bs.modal", () => {
  resetTransactionModalState();
});

transactionForm.addEventListener("submit", async (event) => {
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
    date: data.get("date")
  };

  const transactionBeingEdited = editingTransaction;

  try {
    if (transactionBeingEdited) {
      await updateTransaction(transactionBeingEdited.id, transaction);
    } else {
      await createTransaction({
        ...transaction,
        account_id: currentAccount.id
      });
    }

    resetTransactionModalState();

    bootstrap.Modal.getOrCreateInstance(transactionModal).hide();

    await loadDashboard();

  } catch (error) {
    showError(error.message);
  }
});

document.getElementById("date").value =
  new Date().toISOString().slice(0, 10);

await initialize();
