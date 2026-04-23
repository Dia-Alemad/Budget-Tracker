/**
 * add-transaction.js — Add / Edit transaction logic
 */

document.addEventListener('DOMContentLoaded', async () => {
  const username = await requireAuth();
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
  dateInput.max = todayISO();

  // ── Check if editing ──
  const params = new URLSearchParams(window.location.search);
  const editId = params.get('id');
  let isEditing = false;
  let existingTransaction = null;

  if (editId) {
    const transactions = await getUserTransactions();
    existingTransaction = transactions.find(t => t.id === editId);

    if (existingTransaction) {
      isEditing = true;
      document.getElementById('pageTitle').textContent = 'Edit Transaction';
      document.getElementById('pageSubtitle').textContent = 'Update this transaction';
      document.getElementById('btnSubmit').innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        Update Transaction
      `;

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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked')?.value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = categorySelect.value;
    const description = document.getElementById('description').value.trim();
    const date = dateInput.value;

    let valid = true;

    if (!amount || isNaN(amount) || amount <= 0) {
      validateField(document.getElementById('amount'), 'Enter a positive amount');
      valid = false;
    } else {
      validateField(document.getElementById('amount'), '');
    }

    if (!category) {
      validateField(categorySelect, 'Select a category');
      valid = false;
    } else {
      validateField(categorySelect, '');
    }

    if (!description) {
      validateField(document.getElementById('description'), 'Enter a description');
      valid = false;
    } else {
      validateField(document.getElementById('description'), '');
    }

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

    if (isEditing) {
      const res = await API.put(`/api/transactions/${editId}`, {
        type, amount, category, description, date,
      });
      if (!res.success) {
        showToast('Failed to update', 'error');
        return;
      }
      showToast('Transaction updated successfully', 'success');
    } else {
      const res = await API.post('/api/transactions', {
        type, amount, category, description, date,
      });
      if (!res.success) {
        showToast('Failed to save', 'error');
        return;
      }
      showToast('Transaction added successfully', 'success');
    }

    setTimeout(() => {
      window.location.href = 'transactions.html';
    }, 800);
  });
});
