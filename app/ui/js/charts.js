import { getCategoryById } from "./categories.js";

let timeChart;
let categoryChart;

export async function renderCharts(transactions, isStale = () => false) {
  const byDate = {};
  const byCategory = {};


  for (const transaction of transactions) {
    if (isStale()) return;

    const category = await getCategoryById(transaction.category_id);
    if (isStale()) return;

    if (category.is_expense) {
      const amount = Number(transaction.amount || 0);
      const date = transaction.date || "Unknown";

      byDate[date] = (byDate[date] || 0) + amount;
      byCategory[category.name] = (byCategory[category.name] || 0) + amount;
    }
  }

  if (isStale()) return;

  if (timeChart) timeChart.destroy();
  if (categoryChart) categoryChart.destroy();

  timeChart = new Chart(
    document.getElementById("transactionsChart"),
    {
      type: "line",
      data: {
        labels: Object.keys(byDate).sort(),
        datasets: [{
          label: "Transactions",
          data: Object.keys(byDate).sort().map(date => byDate[date]),
          tension: 0.3,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    }
  );

  categoryChart = new Chart(
    document.getElementById("categoryChart"),
    {
      type: "doughnut",
      data: {
        labels: Object.keys(byCategory),
        datasets: [{
          data: Object.values(byCategory)
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    }
  );
}
