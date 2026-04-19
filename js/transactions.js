/**
 * transactions.js — Transactions list page logic
 */

document.addEventListener('DOMContentLoaded', () => {
  const username = requireAuth();
  if (!username) return;

  setActiveNav();
  initMobileMenu();
  initNavUser();

  const avatar = document.getElementById('navAvatar');
  if (avatar) avatar.textContent = username.charAt(0).toUpperCase();

  document.getElementById('btnLogout').addEventListener('click', logout);

  const settings = getUserSettings(username);
  const currency = settings.currency || 'USD';
  let allTransactions = getUserTransactions(username);
  let deleteTargetId = null;

  // ── Populate Category Filter ──
  const filterCategory = document.getElementById('filterCategory');
  CATEGORIES.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    filterCategory.appendChild(opt);
  });

  // ── Show Overall Balance ──
  const updateBalanceCard = () => {
    const balance = calculateBalance(allTransactions);
    document.getElementById('currentBalance').textContent = formatCurrency(balance, currency);
  };

  // ── Filter & Render ──
  const getFilteredTransactions = () => {
    const search = document.getElementById('filterSearch').value.toLowerCase().trim();
    const type = document.getElementById('filterType').value;
    const category = filterCategory.value;
    const from = document.getElementById('filterFrom').value;
    const to = document.getElementById('filterTo').value;

    return allTransactions.filter(t => {
      if (type !== 'all' && t.type !== type) return false;
      if (category !== 'all' && t.category !== category) return false;
      if (from && t.date < from) return false;
      if (to && t.date > to) return false;
      if (search && !(t.description || '').toLowerCase().includes(search)) return false;
      return true;
    });
  };

  const renderTransactions = () => {
    const filtered = getFilteredTransactions();
    // Sort newest first
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    const listEl = document.getElementById('transactionsList');
    const emptyEl = document.getElementById('transactionsEmpty');
    const countEl = document.getElementById('transactionCount');

    // Update filtered stats
    const filteredIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const filteredExpenses = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    document.getElementById('filteredIncome').textContent = formatCurrency(filteredIncome, currency);
    document.getElementById('filteredExpenses').textContent = formatCurrency(filteredExpenses, currency);

    countEl.textContent = `${filtered.length} transaction${filtered.length !== 1 ? 's' : ''}`;

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      listEl.style.display = 'none';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    listEl.style.display = 'block';

    listEl.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'transactions-list';

    filtered.forEach(t => {
      const item = document.createElement('div');
      item.className = 'transaction-item';
      item.innerHTML = `
        <div class="transaction-icon transaction-icon--${t.type}">
          ${t.type === 'income' ? '↗' : '↘'}
        </div>
        <div class="transaction-details">
          <div class="transaction-desc">${escapeHTML(t.description || t.category)}</div>
          <div class="transaction-meta">
            <span class="badge badge-${t.type}">${t.type}</span>
            <span class="badge badge-category">${t.category}</span>
            <span>${formatDate(t.date)}</span>
          </div>
        </div>
        <div class="transaction-amount transaction-amount--${t.type}">
          ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, currency)}
        </div>
        <div class="transaction-actions">
          <a href="add-transaction.html?id=${t.id}" class="btn-ghost btn-edit" title="Edit">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </a>
          <button class="btn-ghost btn-delete" data-id="${t.id}" title="Delete">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      `;
      list.appendChild(item);
    });

    listEl.appendChild(list);

    // Attach delete listeners
    list.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        deleteTargetId = btn.dataset.id;
        document.getElementById('deleteModal').classList.add('active');
      });
    });
  };

  // ── Filter Event Listeners ──
  document.getElementById('filterSearch').addEventListener('input', renderTransactions);
  document.getElementById('filterType').addEventListener('change', renderTransactions);
  filterCategory.addEventListener('change', renderTransactions);
  document.getElementById('filterFrom').addEventListener('change', renderTransactions);
  document.getElementById('filterTo').addEventListener('change', renderTransactions);

  // ── Clear Filters ──
  document.getElementById('btnClearFilters').addEventListener('click', () => {
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterType').value = 'all';
    filterCategory.value = 'all';
    document.getElementById('filterFrom').value = '';
    document.getElementById('filterTo').value = '';
    renderTransactions();
  });

  // ── Delete Modal ──
  document.getElementById('btnCancelDelete').addEventListener('click', () => {
    document.getElementById('deleteModal').classList.remove('active');
    deleteTargetId = null;
  });

  document.getElementById('btnConfirmDelete').addEventListener('click', () => {
    if (deleteTargetId) {
      allTransactions = allTransactions.filter(t => t.id !== deleteTargetId);
      saveUserTransactions(username, allTransactions);
      deleteTargetId = null;
      document.getElementById('deleteModal').classList.remove('active');
      updateBalanceCard();
      renderTransactions();
      showToast('Transaction deleted', 'success');
    }
  });

  // Close modal on overlay click
  document.getElementById('deleteModal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      e.currentTarget.classList.remove('active');
      deleteTargetId = null;
    }
  });

  // ── Export CSV ──
  document.getElementById('btnExport').addEventListener('click', () => {
    const filtered = getFilteredTransactions();
    if (filtered.length === 0) {
      showToast('No transactions to export', 'error');
      return;
    }
    exportCSV(filtered, currency);
    showToast('CSV downloaded successfully', 'success');
  });

  // ── Export PDF ──
  document.getElementById('btnExportPDF').addEventListener('click', () => {
    const filtered = getFilteredTransactions();
    if (filtered.length === 0) {
      showToast('No transactions to export', 'error');
      return;
    }

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.setTextColor(30, 41, 59);
      doc.text('Transactions Report', 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated on ${formatDate(todayISO())} for ${username}`, 14, 28);

      // Summary of filtered results
      const totalIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const totalExpenses = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const net = totalIncome - totalExpenses;

      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      let y = 40;
      doc.text(`Income: ${formatCurrency(totalIncome, currency)}`, 14, y);
      doc.text(`Expenses: ${formatCurrency(totalExpenses, currency)}`, 80, y);
      doc.text(`Net: ${formatCurrency(net, currency)}`, 150, y);

      y += 12;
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

      const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));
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

      doc.save(`transactions_${todayISO()}.pdf`);
      showToast('PDF exported successfully', 'success');
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('PDF export failed. Try again.', 'error');
    }
  });

  // ── Initial Render ──
  updateBalanceCard();
  renderTransactions();
});

const escapeHTML = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};
