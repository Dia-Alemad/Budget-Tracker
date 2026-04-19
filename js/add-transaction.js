/**
 * add-transaction.js — Add / Edit transaction logic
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

  // ── Populate Categories ──
  const categorySelect = document.getElementById('category');
  CATEGORIES.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });

  // ── Set default date to today ──
  const dateInput = document.getElementById('date');
  dateInput.value = todayISO();
  dateInput.max = todayISO(); // No future dates

  // ── Check if editing ──
  const params = new URLSearchParams(window.location.search);
  const editId = params.get('id');
  let isEditing = false;
  let existingTransaction = null;

  if (editId) {
    const transactions = getUserTransactions(username);
    existingTransaction = transactions.find(t => t.id === editId);

    if (existingTransaction) {
      isEditing = true;
      document.getElementById('pageTitle').textContent = 'Edit Transaction';
      document.getElementById('pageSubtitle').textContent = 'Update this transaction';
      document.getElementById('btnSubmit').innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        Update Transaction
      `;

      // Pre-fill form
      if (existingTransaction.type === 'income') {
        document.getElementById('typeIncome').checked = true;
      } else {
        document.getElementById('typeExpense').checked = true;
      }
      document.getElementById('amount').value = existingTransaction.amount;
      categorySelect.value = existingTransaction.category;
      document.getElementById('description').value = existingTransaction.description || '';
      dateInput.value = existingTransaction.date;
    }
  }

  // ── Form Submit ──
  const form = document.getElementById('transactionForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked')?.value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = categorySelect.value;
    const description = document.getElementById('description').value.trim();
    const date = dateInput.value;

    let valid = true;

    // Validate amount
    if (!amount || isNaN(amount) || amount <= 0) {
      validateField(document.getElementById('amount'), 'Enter a positive amount');
      valid = false;
    } else {
      validateField(document.getElementById('amount'), '');
    }

    // Validate category
    if (!category) {
      validateField(categorySelect, 'Select a category');
      valid = false;
    } else {
      validateField(categorySelect, '');
    }

    // Validate description
    if (!description) {
      validateField(document.getElementById('description'), 'Enter a description');
      valid = false;
    } else {
      validateField(document.getElementById('description'), '');
    }

    // Validate date
    if (!date) {
      validateField(dateInput, 'Select a date');
      valid = false;
    } else if (date > todayISO()) {
      validateField(dateInput, 'Date cannot be in the future');
      valid = false;
    } else {
      validateField(dateInput, '');
    }

    if (!valid) return;

    const transactions = getUserTransactions(username);

    if (isEditing) {
      // Update existing
      const idx = transactions.findIndex(t => t.id === editId);
      if (idx !== -1) {
        transactions[idx] = {
          ...transactions[idx],
          type,
          amount,
          category,
          description,
          date,
        };
      }
      showToast('Transaction updated successfully', 'success');
    } else {
      // Create new
      const newTransaction = {
        id: generateId(),
        type,
        amount,
        category,
        description,
        date,
      };
      transactions.push(newTransaction);
      showToast('Transaction added successfully', 'success');
    }

    saveUserTransactions(username, transactions);

    // Redirect after short delay
    setTimeout(() => {
      window.location.href = 'transactions.html';
    }, 800);
  });
});
