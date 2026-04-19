/**
 * dashboard.js — Dashboard page logic
 */

document.addEventListener('DOMContentLoaded', () => {
  const username = requireAuth();
  if (!username) return;

  // Init nav
  setActiveNav();
  initMobileMenu();
  initNavUser();

  // Set avatar initial
  const avatar = document.getElementById('navAvatar');
  if (avatar) avatar.textContent = username.charAt(0).toUpperCase();

  // Logout
  document.getElementById('btnLogout').addEventListener('click', logout);

  // Load data
  const transactions = getUserTransactions(username);
  const settings = getUserSettings(username);
  const currency = settings.currency || 'USD';

  // ── Stat Cards ──
  const balance = calculateBalance(transactions);
  const income = calculateTotalIncome(transactions);
  const expenses = calculateTotalExpenses(transactions);

  document.getElementById('totalBalance').textContent = formatCurrency(balance, currency);
  document.getElementById('totalIncome').textContent = formatCurrency(income, currency);
  document.getElementById('totalExpenses').textContent = formatCurrency(expenses, currency);

  // ── Recent Transactions ──
  const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const recent = sorted.slice(0, 5);
  const container = document.getElementById('recentTransactions');
  const emptyEl = document.getElementById('transactionsEmpty');

  if (recent.length === 0) {
    container.style.display = 'none';
    emptyEl.style.display = 'block';
  } else {
    emptyEl.style.display = 'none';
    const list = document.createElement('div');
    list.className = 'transactions-list';

    recent.forEach(t => {
      const item = document.createElement('div');
      item.className = 'transaction-item';
      item.innerHTML = `
        <div class="transaction-icon transaction-icon--${t.type}">
          ${t.type === 'income' ? '↗' : '↘'}
        </div>
        <div class="transaction-details">
          <div class="transaction-desc">${escapeHTML(t.description || t.category)}</div>
          <div class="transaction-meta">
            <span class="badge badge-category">${t.category}</span>
            <span>${formatDate(t.date)}</span>
          </div>
        </div>
        <div class="transaction-amount transaction-amount--${t.type}">
          ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currency)}
        </div>
      `;
      list.appendChild(item);
    });

    container.appendChild(list);
  }

  // ── Spending Chart (Doughnut) ──
  const expenseTransactions = transactions.filter(t => t.type === 'expense');
  const chartEmpty = document.getElementById('chartEmpty');
  const canvas = document.getElementById('summaryChart');

  if (expenseTransactions.length === 0) {
    canvas.style.display = 'none';
    chartEmpty.style.display = 'block';
  } else {
    chartEmpty.style.display = 'none';

    // Aggregate by category
    const categoryTotals = {};
    expenseTransactions.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);
    const colors = labels.map(l => CATEGORY_COLORS[l] || '#6b7280');

    new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '65%',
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
});

