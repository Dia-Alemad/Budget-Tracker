/**
 * reports.js — Reports & Charts page logic
 */

// ═══ Chart instances (module-scoped for cleanup across navigations) ═══
let categoryChartInstance = null;
let monthlyChartInstance = null;
let balanceChartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
  const username = requireAuth();
  if (!username) return;

  setActiveNav();
  initMobileMenu();
  initNavUser();

  const avatar = document.getElementById('navAvatar');
  if (avatar) avatar.textContent = username.charAt(0).toUpperCase();

  document.getElementById('btnLogout').addEventListener('click', logout);

  const transactions = getUserTransactions(username);
  const settings = getUserSettings(username);
  const currency = settings.currency || 'USD';

  const emptyEl = document.getElementById('reportsEmpty');
  const chartsSection = document.getElementById('chartsSection');

  if (transactions.length === 0) {
    emptyEl.style.display = 'block';
    chartsSection.style.display = 'none';
    return;
  }

  emptyEl.style.display = 'none';
  chartsSection.style.display = 'block';



  // ═══ 1. Spending by Category — Doughnut ═══
  const expenses = transactions.filter(t => t.type === 'expense');
  const categoryTotals = {};
  expenses.forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  const catLabels = Object.keys(categoryTotals);
  const catData = Object.values(categoryTotals);
  const catColors = catLabels.map(l => CATEGORY_COLORS[l] || '#6b7280');

  if (catLabels.length > 0) {
    const ctx1 = document.getElementById('categoryChart');
    if (categoryChartInstance) {
      categoryChartInstance.destroy();
      categoryChartInstance = null;
    }
    categoryChartInstance = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: catLabels,
        datasets: [{
          data: catData,
          backgroundColor: catColors,
          borderWidth: 0,
          hoverOffset: 10,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 16,
              usePointStyle: true,
              pointStyleWidth: 8,
              font: { size: 12, family: 'Inter' },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = ctx.raw;
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = ((val / total) * 100).toFixed(1);
                return ` ${ctx.label}: ${formatCurrency(val, currency)} (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }

  // ═══ 2. Monthly Income vs Expenses — Bar (last 6 months) ═══
  const now = new Date();
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    last6Months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    });
  }

  const monthlyIncome = last6Months.map(m =>
    transactions
      .filter(t => t.type === 'income' && t.date.startsWith(m.key))
      .reduce((s, t) => s + t.amount, 0)
  );

  const monthlyExpenses = last6Months.map(m =>
    transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(m.key))
      .reduce((s, t) => s + t.amount, 0)
  );

  const ctx2 = document.getElementById('monthlyChart');
  if (monthlyChartInstance) {
    monthlyChartInstance.destroy();
    monthlyChartInstance = null;
  }
  monthlyChartInstance = new Chart(ctx2, {
    type: 'bar',
    data: {
      labels: last6Months.map(m => m.label),
      datasets: [
        {
          label: 'Income',
          data: monthlyIncome,
          backgroundColor: 'rgba(34, 197, 94, 0.8)',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Expenses',
          data: monthlyExpenses,
          backgroundColor: 'rgba(239, 68, 68, 0.8)',
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            pointStyleWidth: 8,
            font: { size: 12, family: 'Inter' },
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw, currency)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11, family: 'Inter' } },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: {
            font: { size: 11, family: 'Inter' },
            callback: (val) => formatCurrency(val, currency),
          },
        },
      },
    },
  });

  // ═══ 3. Cumulative Balance Over Time — Line ═══
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
  let cumulative = 0;
  const balanceData = sorted.map(t => {
    cumulative += t.type === 'income' ? t.amount : -t.amount;
    return { x: t.date, y: cumulative };
  });

  // Group by date for cleaner chart
  const dateMap = {};
  balanceData.forEach(d => {
    dateMap[d.x] = d.y; // last cumulative value on that date
  });

  const balanceDates = Object.keys(dateMap);
  const balanceValues = Object.values(dateMap);

  const ctx3 = document.getElementById('balanceChart');
  if (balanceChartInstance) {
    balanceChartInstance.destroy();
    balanceChartInstance = null;
  }
  balanceChartInstance = new Chart(ctx3, {
    type: 'line',
    data: {
      labels: balanceDates.map(d => formatDate(d)),
      datasets: [{
        label: 'Balance',
        data: balanceValues,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
        pointBackgroundColor: '#3b82f6',
        borderWidth: 2.5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` Balance: ${formatCurrency(ctx.raw, currency)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: 10, family: 'Inter' },
            maxTicksLimit: 10,
          },
        },
        y: {
          grid: { color: 'rgba(0,0,0,0.04)' },
          ticks: {
            font: { size: 11, family: 'Inter' },
            callback: (val) => formatCurrency(val, currency),
          },
        },
      },
    },
  });

  // ═══ 4. Monthly Breakdown Table ═══
  // Get all months that have transactions
  const allMonthKeys = new Set();
  transactions.forEach(t => {
    allMonthKeys.add(t.date.substring(0, 7));
  });

  const sortedMonths = [...allMonthKeys].sort().reverse();
  const tableBody = document.getElementById('monthlyTableBody');

  sortedMonths.forEach(monthKey => {
    const monthTxns = transactions.filter(t => t.date.startsWith(monthKey));
    const inc = monthTxns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const exp = monthTxns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = inc - exp;

    const [year, month] = monthKey.split('-');
    const monthName = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const row = document.createElement('tr');
    row.style.borderBottom = '1px solid var(--color-border-light)';
    row.innerHTML = `
      <td style="padding:12px 8px; font-weight:500;">${monthName}</td>
      <td style="padding:12px 8px; text-align:right; color:var(--color-income); font-weight:600;">+${formatCurrency(inc, currency)}</td>
      <td style="padding:12px 8px; text-align:right; color:var(--color-expense); font-weight:600;">-${formatCurrency(exp, currency)}</td>
      <td style="padding:12px 8px; text-align:right; font-weight:700; color:${net >= 0 ? 'var(--color-income)' : 'var(--color-expense)'};">${formatCurrency(net, currency)}</td>
    `;
    tableBody.appendChild(row);
  });

  // ═══ Export CSV ═══
  document.getElementById('btnExportCSV').addEventListener('click', () => {
    if (transactions.length === 0) {
      showToast('No transactions to export', 'error');
      return;
    }
    exportCSV(transactions, currency);
    showToast('CSV exported successfully', 'success');
  });

  // ═══ Export PDF ═══
  document.getElementById('btnExportPDF').addEventListener('click', () => {
    if (transactions.length === 0) {
      showToast('No transactions to export', 'error');
      return;
    }

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.setTextColor(30, 41, 59);
      doc.text('Budget Tracker Report', 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated on ${formatDate(todayISO())} for ${username}`, 14, 28);

      // Summary
      const totalIncome = calculateTotalIncome(transactions);
      const totalExpenses = calculateTotalExpenses(transactions);
      const balance = calculateBalance(transactions);

      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);

      let y = 40;
      doc.text(`Total Income: ${formatCurrency(totalIncome, currency)}`, 14, y);
      y += 8;
      doc.text(`Total Expenses: ${formatCurrency(totalExpenses, currency)}`, 14, y);
      y += 8;
      doc.text(`Balance: ${formatCurrency(balance, currency)}`, 14, y);

      y += 16;
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.text('Date', 14, y);
      doc.text('Type', 44, y);
      doc.text('Category', 70, y);
      doc.text('Description', 105, y);
      doc.text('Amount', 175, y);
      doc.setFont(undefined, 'normal');

      y += 2;
      doc.setDrawColor(226, 232, 240);
      doc.line(14, y, 196, y);
      y += 6;

      const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
      sorted.forEach(t => {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.setTextColor(30, 41, 59);
        doc.text(t.date, 14, y);
        doc.setTextColor(t.type === 'income' ? 34 : 239, t.type === 'income' ? 197 : 68, t.type === 'income' ? 94 : 68);
        doc.text(t.type, 44, y);
        doc.setTextColor(100, 116, 139);
        doc.text(t.category, 70, y);
        doc.text((t.description || '').substring(0, 30), 105, y);
        doc.setTextColor(30, 41, 59);
        doc.text(formatCurrency(t.amount, currency), 175, y);
        y += 7;
      });

      doc.save(`budget_report_${todayISO()}.pdf`);
      showToast('PDF exported successfully', 'success');
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('PDF export failed. Try again.', 'error');
    }
  });
});
