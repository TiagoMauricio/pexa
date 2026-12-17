import { api } from "./api.js";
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

export async function renderTransactions(transactions) {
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

    const transactionCategory = await getCategoryById(transaction.category_id)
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
