import { api } from "./api.js";
import { TRANSACTIONS_ENDPOINT, ACCOUNTS_ENDPOINT } from "./constants.js"

export async function getTransactions(accountId) {
  const result = await api.get(`${ACCOUNTS_ENDPOINT}/${accountId}/transactions`);

  // Supports either an array or { items: [...] }.
  return Array.isArray(result) ? result : result.items ?? [];
}

export async function createTransaction(transaction, accountId) {
  return api.post(TRANSACTIONS_ENDPOINT, transaction);
}

export function renderTransactions(transactions) {
  const table = document.getElementById("transactionsTable");

  if (!transactions.length) {
    table.innerHTML = `
      <tr>
        <td colspan="4" class="text-muted">No transactions found.</td>
      </tr>`;
    return;
  }

  table.replaceChildren();

  for (const transaction of transactions) {
    const row = document.createElement("tr");

    const values = [
      transaction.date ?? "",
      transaction.description ?? "",
      transaction.category ?? "",
      Number(transaction.amount ?? 0).toFixed(2)
    ];

    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }

    row.lastElementChild.classList.add("text-end");
    table.appendChild(row);
  }
}

export function calculateSummary(transactions) {
  const total = transactions.reduce(
    (sum, transaction) => sum + Number(transaction.amount || 0), 0
  );

  return {
    total,
    count: transactions.length,
    average: transactions.length ? total / transactions.length : 0
  };
}
