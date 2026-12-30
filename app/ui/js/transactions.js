import { api } from "./api.js";
import { getCurrentUser } from "./auth.js";
import { TRANSACTIONS_ENDPOINT, ACCOUNTS_ENDPOINT } from "./constants.js"
import { getCategoryById } from "./categories.js"

export async function getTransactions(accountId) {
  const result = await api.get(`${ACCOUNTS_ENDPOINT}/${accountId}/transactions`);

  // Supports either an array or { items: [...] }.
  return Array.isArray(result) ? result : result.items ?? [];
}

export async function createTransaction(transaction) {
  return api.post(TRANSACTIONS_ENDPOINT, transaction);
}

export async function updateTransaction(id, transaction) {
  return api.patch(`${TRANSACTIONS_ENDPOINT}/${id}`, transaction);
}

export async function deleteTransaction(id) {
  return api.delete(`${TRANSACTIONS_ENDPOINT}/${id}`);
}

export function isOwnTransaction(transaction) {
  return String(transaction.user_id) === String(getCurrentUser());
}

export async function renderTransactions(
  transactions,
  isStale = () => false,
  actions = {}
) {
  const table = document.getElementById("transactionsTable");
  const { onEdit, onDelete } = actions;

  if (isStale()) return;

  if (!transactions.length) {
    table.innerHTML = `
      <tr>
        <td colspan="5" class="text-muted">No transactions found.</td>
      </tr>`;
    return;
  }

  table.replaceChildren();

  for (const transaction of transactions) {
    if (isStale()) return;

    const row = document.createElement("tr");

    const transactionCategory = await getCategoryById(transaction.category_id)
    if (isStale()) return;

    const transactionValue = !transactionCategory.is_expense ? transaction.amount : transaction.amount * -1
    const values = [
      transaction.date ?? "",
      transaction.description ?? "",
      transactionCategory.name ?? "",
      Number(transactionValue ?? null).toFixed(2)
    ];

    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }

    row.lastElementChild.classList.add("text-end");

    const actionCell = document.createElement("td");
    actionCell.className = "text-end";

    if (isOwnTransaction(transaction)) {
      const buttonGroup = document.createElement("div");
      buttonGroup.className = "d-inline-flex gap-1";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "btn btn-outline-secondary btn-sm";
      editButton.textContent = "Edit";
      if (typeof onEdit === "function") {
        editButton.addEventListener("click", () => onEdit(transaction));
      }

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn btn-outline-danger btn-sm";
      deleteButton.textContent = "Delete";
      if (typeof onDelete === "function") {
        deleteButton.addEventListener("click", () => onDelete(transaction));
      }

      buttonGroup.append(editButton, deleteButton);
      actionCell.appendChild(buttonGroup);
    }

    row.appendChild(actionCell);
    table.appendChild(row);
  }
}

export async function calculateSummary(transactions) {
  let income = 0;
  let balance = 0;
  let volume = 0;
  for (const t of transactions) {
    volume = volume + t.amount
    // don't like this
    const tc = await getCategoryById(t.category_id);
    income = tc.is_expense ? income : income + t.amount
    balance = tc.is_expense ? balance - t.amount : balance + t.amount
  }


  return {
    volume,
    income,
    balance
  };
}
