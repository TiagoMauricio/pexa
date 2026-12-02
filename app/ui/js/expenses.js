import { api } from "./api.js";

const EXPENSES_ENDPOINT = "/api/expenses";

export async function getExpenses() {
  const result = await api.get(EXPENSES_ENDPOINT);

  // Supports either an array or { items: [...] }.
  return Array.isArray(result) ? result : result.items ?? [];
}

export async function createExpense(expense) {
  return api.post(EXPENSES_ENDPOINT, expense);
}

export function renderExpenses(expenses) {
  const table = document.getElementById("expensesTable");

  if (!expenses.length) {
    table.innerHTML = `
      <tr>
        <td colspan="4" class="text-muted">No expenses found.</td>
      </tr>`;
    return;
  }

  table.replaceChildren();

  for (const expense of expenses) {
    const row = document.createElement("tr");

    const values = [
      expense.date ?? "",
      expense.description ?? "",
      expense.category ?? "",
      Number(expense.amount ?? 0).toFixed(2)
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

export function calculateSummary(expenses) {
  const total = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  );

  return {
    total,
    count: expenses.length,
    average: expenses.length ? total / expenses.length : 0
  };
}
