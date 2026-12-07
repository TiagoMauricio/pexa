import { getCategoryById } from "./categories";

let timeChart;
let categoryChart;

export function renderCharts(transactions) {
  const byDate = {};
  const byCategory = {};

  for (const transaction of transactions) {
    const amount = Number(transaction.amount || 0);
    const date = transaction.date || "Unknown";
    const category = getCategoryById(transaction.category_id).name || "Other";

    byDate[date] = (byDate[date] || 0) + amount;
    byCategory[category] = (byCategory[category] || 0) + amount;
  }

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
