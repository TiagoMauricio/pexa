import { isAuthenticated, logout, getCurrentUser } from "./auth.js";
import { getUserAccounts } from "./accounts.js";
import { LOGIN_PAGE } from "./constants.js";
import { loadUserEmail, formatDate } from "./ui.js";

if (!isAuthenticated()) {
  window.location.replace(LOGIN_PAGE);
} else {
  init();
}

async function init() {
  loadUserEmail();

  document.getElementById("logoutBtn").addEventListener("click", logout);

  const statusCard = document.getElementById("accountsStatusCard");
  const loading = document.getElementById("accountsLoading");
  const empty = document.getElementById("accountsEmpty");
  const error = document.getElementById("errorMessage");
  const errorText = document.getElementById("accountsErrorMessage");
  const retryButton = document.getElementById("retryAccountsBtn");

  const sections = {
    owned: {
      card: document.getElementById("ownedAccountsCard"),
      tbody: document.getElementById("ownedAccountsTable"),
      wrapper: document.getElementById("ownedAccountsTableWrapper"),
      empty: document.getElementById("ownedAccountsEmpty")
    },
    member: {
      card: document.getElementById("memberAccountsCard"),
      tbody: document.getElementById("memberAccountsTable"),
      wrapper: document.getElementById("memberAccountsTableWrapper"),
      empty: document.getElementById("memberAccountsEmpty")
    }
  };

  let requestInProgress = false;

  function clearError() {
    error.classList.add("d-none");
    errorText.textContent = "";
  }

  function showError(message) {
    errorText.textContent = message;
    error.classList.remove("d-none");
  }

  function resetSection(section) {
    section.tbody.replaceChildren();
    section.card.classList.add("d-none");
    section.wrapper.classList.add("d-none");
    section.empty.classList.add("d-none");
  }

  function renderRow(account) {
    const row = document.createElement("tr");

    const name = document.createElement("td");
    name.className = "fw-semibold";
    name.textContent = account.name ?? "";

    const description = document.createElement("td");
    description.textContent = account.description || "—";

    const currency = document.createElement("td");
    currency.textContent = account.currency_code ?? "";

    const created = document.createElement("td");
    created.textContent = formatDate(account.created_at);

    const members = document.createElement("td");
    members.className = "text-end";
    members.textContent = String(account.member_count ?? 0);

    row.append(name, description, currency, created, members);
    return row;
  }

  function renderSection(section, accounts) {
    section.tbody.replaceChildren();

    if (accounts.length === 0) {
      section.card.classList.remove("d-none");
      section.empty.classList.remove("d-none");
      return;
    }

    for (const account of accounts) {
      section.tbody.appendChild(renderRow(account));
    }

    section.card.classList.remove("d-none");
    section.wrapper.classList.remove("d-none");
  }

  function isOwnedByUser(account, userId) {
    return (
      account.owner !== null &&
      account.owner !== undefined &&
      String(account.owner) === String(userId)
    );
  }

  async function loadAccounts() {
    if (requestInProgress) return;

    requestInProgress = true;
    clearError();
    statusCard.classList.remove("d-none");
    loading.classList.remove("d-none");
    empty.classList.add("d-none");
    resetSection(sections.owned);
    resetSection(sections.member);

    try {
      const userId = getCurrentUser();
      const accounts = await getUserAccounts(userId);

      if (!Array.isArray(accounts) || accounts.length === 0) {
        empty.classList.remove("d-none");
        return;
      }

      const owned = accounts.filter((account) => isOwnedByUser(account, userId));
      const member = accounts.filter((account) => !isOwnedByUser(account, userId));

      renderSection(sections.owned, owned);
      renderSection(sections.member, member);
      statusCard.classList.add("d-none");
    } catch (err) {
      statusCard.classList.add("d-none");
      showError(err.message || "Unable to load accounts.");
    } finally {
      loading.classList.add("d-none");
      requestInProgress = false;
    }
  }

  retryButton.addEventListener("click", loadAccounts);

  await loadAccounts();
}
