import { isAuthenticated, logout, getCurrentUser } from "./auth.js";
import {
  getUserAccounts,
  createAccount,
  getAccountMembers,
  addAccountMember,
  removeAccountMember,
  isOwnedByUser
} from "./accounts.js";
import { LOGIN_PAGE } from "./constants.js";
import { loadUserEmail, formatDate, renderRoleBadge } from "./ui.js";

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

  const membersModalEl = document.getElementById("membersModal");
  const membersModal = bootstrap.Modal.getOrCreateInstance(membersModalEl);
  const membersModalTitle = document.getElementById("membersModalTitle");
  const membersError = document.getElementById("membersError");
  const membersErrorMessage = document.getElementById("membersErrorMessage");
  const retryMembersButton = document.getElementById("retryMembersBtn");
  const membersLoading = document.getElementById("membersLoading");
  const membersEmpty = document.getElementById("membersEmpty");
  const membersTableWrapper = document.getElementById("membersTableWrapper");
  const membersTableBody = document.getElementById("membersTableBody");
  const addMemberForm = document.getElementById("addMemberForm");
  const memberEmail = document.getElementById("memberEmail");
  const addMemberButton = document.getElementById("addMemberButton");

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

  const accountsById = new Map();
  let requestInProgress = false;
  let activeAccount = null;
  let membersRequestSeq = 0;
  let addMemberInProgress = false;

  function clearError() {
    error.classList.add("d-none");
    errorText.textContent = "";
  }

  function showError(message) {
    errorText.textContent = message;
    error.classList.remove("d-none");
  }

  function clearMembersError() {
    membersErrorMessage.textContent = "";
    membersError.classList.add("d-none");
    retryMembersButton.classList.add("d-none");
  }

  function showMembersError(message, showRetry = false) {
    membersErrorMessage.textContent = message;
    membersError.classList.remove("d-none");
    retryMembersButton.classList.toggle("d-none", !showRetry);
  }

  function resetSection(section) {
    section.tbody.replaceChildren();
    section.card.classList.add("d-none");
    section.wrapper.classList.add("d-none");
    section.empty.classList.add("d-none");
  }

  function renderRow(account, userId) {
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

    const actions = document.createElement("td");
    actions.className = "text-end";

    const membersButton = document.createElement("button");
    membersButton.type = "button";
    membersButton.className = "btn btn-sm btn-outline-primary";
    membersButton.dataset.accountId = String(account.id);
    membersButton.textContent = isOwnedByUser(account, userId)
      ? "Manage members"
      : "View members";
    actions.appendChild(membersButton);

    row.append(name, description, currency, created, members, actions);
    return row;
  }

  function renderSection(section, accounts, userId) {
    section.tbody.replaceChildren();

    if (accounts.length === 0) {
      section.card.classList.remove("d-none");
      section.empty.classList.remove("d-none");
      return;
    }

    for (const account of accounts) {
      section.tbody.appendChild(renderRow(account, userId));
    }

    section.card.classList.remove("d-none");
    section.wrapper.classList.remove("d-none");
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

      accountsById.clear();

      if (!Array.isArray(accounts) || accounts.length === 0) {
        empty.classList.remove("d-none");
        return;
      }

      for (const account of accounts) {
        accountsById.set(String(account.id), account);
      }

      const owned = accounts.filter((account) => isOwnedByUser(account, userId));
      const member = accounts.filter((account) => !isOwnedByUser(account, userId));

      renderSection(sections.owned, owned, userId);
      renderSection(sections.member, member, userId);
      statusCard.classList.add("d-none");
    } catch (err) {
      statusCard.classList.add("d-none");
      showError(err.message || "Unable to load accounts.");
    } finally {
      loading.classList.add("d-none");
      requestInProgress = false;
    }
  }

  function renderMemberRow(member, canManageMembers, currentUserId) {
    const row = document.createElement("tr");

    const name = document.createElement("td");
    name.className = "fw-semibold";
    name.textContent = member.name || "—";

    if (
      currentUserId !== null &&
      currentUserId !== undefined &&
      member.user_id !== null &&
      member.user_id !== undefined &&
      String(member.user_id) === String(currentUserId)
    ) {
      name.append(
        document.createTextNode(" "),
        Object.assign(document.createElement("span"), {
          className: "text-muted fw-normal",
          textContent: "(you)"
        })
      );
    }

    const email = document.createElement("td");
    email.textContent = member.email || "—";

    const role = document.createElement("td");
    const badge = document.createElement("span");
    renderRoleBadge(badge, Boolean(member.is_owner));
    role.appendChild(badge);

    const joined = document.createElement("td");
    joined.textContent = formatDate(member.joined_at);

    const actions = document.createElement("td");
    actions.className = "text-end";

    if (canManageMembers && !member.is_owner) {
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "btn btn-sm btn-outline-danger";
      removeButton.dataset.removeUserId = String(member.user_id);
      removeButton.textContent = "Remove";
      actions.appendChild(removeButton);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "text-muted";
      placeholder.textContent = "—";
      actions.appendChild(placeholder);
    }

    row.append(name, email, role, joined, actions);
    return row;
  }

  function renderMembers(account, members) {
    membersTableBody.replaceChildren();

    if (members.length === 0) {
      membersTableWrapper.classList.add("d-none");
      membersEmpty.classList.remove("d-none");
      return;
    }

    const sortedMembers = [...members].sort(
      (a, b) => Number(Boolean(b.is_owner)) - Number(Boolean(a.is_owner))
    );
    const currentUserId = getCurrentUser();

    for (const member of sortedMembers) {
      membersTableBody.appendChild(
        renderMemberRow(member, Boolean(account.isOwner), currentUserId)
      );
    }

    membersEmpty.classList.add("d-none");
    membersTableWrapper.classList.remove("d-none");
  }

  async function loadMembers(account) {
    const requestId = ++membersRequestSeq;

    clearMembersError();
    membersTableBody.replaceChildren();
    membersEmpty.classList.add("d-none");
    membersTableWrapper.classList.add("d-none");
    membersLoading.classList.remove("d-none");

    try {
      const members = await getAccountMembers(account.id);

      if (
        requestId !== membersRequestSeq ||
        !activeAccount ||
        String(activeAccount.id) !== String(account.id)
      ) {
        return;
      }

      membersLoading.classList.add("d-none");
      renderMembers(account, Array.isArray(members) ? members : []);
    } catch (err) {
      if (
        requestId !== membersRequestSeq ||
        !activeAccount ||
        String(activeAccount.id) !== String(account.id)
      ) {
        return;
      }

      membersLoading.classList.add("d-none");
      showMembersError(err?.message || "Unable to load members.", true);
    }
  }

  function openMembersModal(account) {
    const isOwner = isOwnedByUser(account, getCurrentUser()) === true;

    activeAccount = {
      id: account.id,
      name: account.name ?? "",
      isOwner
    };

    membersModalTitle.textContent = `Members — ${activeAccount.name || "Account"}`;
    addMemberForm.classList.toggle("d-none", !isOwner);
    memberEmail.value = "";

    if (!addMemberInProgress) {
      addMemberButton.disabled = false;
      addMemberButton.textContent = "Add member";
    }

    clearMembersError();
    membersModal.show();
    loadMembers(activeAccount);
  }

  function handleMembersButtonClick(event) {
    const button = event.target.closest("button[data-account-id]");
    if (!button) return;

    const account = accountsById.get(String(button.dataset.accountId));
    if (!account) return;

    openMembersModal(account);
  }

  async function removeMember(button) {
    if (!activeAccount || !activeAccount.isOwner || button.disabled) return;

    const userId = button.dataset.removeUserId;
    if (!userId) return;
    if (!window.confirm("Remove this member from the account?")) return;

    const account = activeAccount;
    button.disabled = true;
    button.textContent = "Removing…";

    try {
      await removeAccountMember(account.id, userId);

      if (
        activeAccount &&
        String(activeAccount.id) === String(account.id)
      ) {
        await loadMembers(account);
      }

      await loadAccounts();
    } catch (err) {
      if (
        activeAccount &&
        String(activeAccount.id) === String(account.id)
      ) {
        showMembersError(err?.message || "Unable to remove member.");
      }

      if (button.isConnected) {
        button.disabled = false;
        button.textContent = "Remove";
      }
    }
  }

  sections.owned.tbody.addEventListener("click", handleMembersButtonClick);
  sections.member.tbody.addEventListener("click", handleMembersButtonClick);

  membersTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove-user-id]");
    if (!button) return;
    removeMember(button);
  });

  retryMembersButton.addEventListener("click", () => {
    if (!activeAccount) return;
    loadMembers(activeAccount);
  });

  addMemberForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (addMemberInProgress || !activeAccount || !activeAccount.isOwner) return;

    const email = memberEmail.value.trim();
    memberEmail.value = email;

    if (!addMemberForm.reportValidity()) return;

    const account = activeAccount;
    addMemberInProgress = true;
    addMemberButton.disabled = true;
    addMemberButton.textContent = "Adding…";
    clearMembersError();

    try {
      await addAccountMember(account.id, email);

      if (
        activeAccount &&
        String(activeAccount.id) === String(account.id)
      ) {
        memberEmail.value = "";
        await loadMembers(account);
      }

      await loadAccounts();
    } catch (err) {
      if (
        activeAccount &&
        String(activeAccount.id) === String(account.id)
      ) {
        showMembersError(err?.message || "Unable to add member.");
      }
    } finally {
      addMemberInProgress = false;
      addMemberButton.disabled = false;
      addMemberButton.textContent = "Add member";
    }
  });


  const accountForm = document.getElementById("accountForm");
  const createAccountButton = document.getElementById("createAccountButton");
  const accountError = document.getElementById("accountError");

  accountForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (createAccountButton.disabled) return;

    accountError.textContent = "";
    accountError.classList.add("d-none");
    createAccountButton.disabled = true;
    createAccountButton.textContent = "Creating...";

    const data = new FormData(accountForm);
    const description = String(data.get("description") || "").trim();
    const payload = {
      name: String(data.get("name") || "").trim(),
      currency_code: data.get("currency_code"),
      description: description || null
    };

    try {
      await createAccount(payload);
      accountForm.reset();
      bootstrap.Modal.getOrCreateInstance(
        document.getElementById("accountModal")
      ).hide();
      await loadAccounts();
    } catch (err) {
      accountError.textContent = err?.message || "Unable to create account.";
      accountError.classList.remove("d-none");
      return;
    } finally {
      createAccountButton.disabled = false;
      createAccountButton.textContent = "Create account";
    }
  });

  retryButton.addEventListener("click", loadAccounts);

  await loadAccounts();
}
