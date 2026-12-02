let timeChart;
let categoryChart;

export function renderCharts(expenses) {
  const byDate = {};
  const byCategory = {};

  for (const expense of expenses) {
    const amount = Number(expense.amount || 0);
    const date = expense.date || "Unknown";
    const category = expense.category || "Other";

    byDate[date] = (byDate[date] || 0) + amount;
    byCategory[category] = (byCategory[category] || 0) + amount;
  }

  if (timeChart) timeChart.destroy();
  if (categoryChart) categoryChart.destroy();

  timeChart = new Chart(
    document.getElementById("expensesChart"),
    {
      type: "line",
      data: {
        labels: Object.keys(byDate).sort(),
        datasets: [{
          label: "Expenses",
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
