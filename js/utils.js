/**
 * utils.js — Shared utility functions for Budget Tracker
 * (Rewritten: localStorage replaced with API calls to Express backend)
 */

// ── Current user state (set by requireAuth) ──
let currentUser = null; // { username, settings }

// ── API Helper ──
const API = {
  get: (url) =>
    fetch(url, { credentials: 'include' }).then((r) => r.json()),

  post: (url, body) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    }).then((r) => r.json()),

  put: (url, body) =>
    fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    }).then((r) => r.json()),

  delete: (url) =>
    fetch(url, {
      method: 'DELETE',
      credentials: 'include',
    }).then((r) => r.json()),
};

// ── Auth ──
const requireAuth = async () => {
  const res = await API.get('/api/auth/me');
  if (!res.success) {
    window.location.href = 'index.html';
    return null;
  }
  currentUser = res.data; // { username, settings }
  return currentUser.username;
};

const logout = async () => {
  await API.post('/api/auth/logout', {});
  window.location.href = 'index.html';
};

// ── Transaction Helpers (async, API-backed) ──
const getUserTransactions = async () => {
  const res = await API.get('/api/transactions');
  if (!res.success) return [];
  // Normalize MongoDB _id → id so the rest of the frontend works unchanged
  return res.data.map((t) => ({ ...t, id: t._id }));
};

// ── Settings Helpers (async, API-backed) ──
const getUserSettings = async () => {
  const res = await API.get('/api/settings');
  return res.success ? res.data : { currency: 'USD' };
};

// ── Currency Formatting ──
const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  SAR: '﷼',
  TRY: '₺',
};

const formatCurrency = (amount, currencyCode = 'USD') => {
  const symbol = CURRENCY_SYMBOLS[currencyCode] || '$';
  const num = parseFloat(amount);
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
};

// ── Date Formatting ──
const formatDate = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const todayISO = () => {
  const d = new Date();
  return d.toISOString().split('T')[0];
};

// ── Categories ──
const CATEGORIES = [
  'Bills',
  'Education',
  'Entertainment',
  'Food',
  'Freelance',
  'Gifts',
  'Health',
  'Housing',
  'Savings',
  'Salary',
  'Shopping',
  'Subscriptions',
  'Transport',
  'Travel',
  'Other',
];

const CATEGORY_COLORS = {
  Bills:         '#f59e0b',
  Education:     '#06b6d4',
  Entertainment: '#ec4899',
  Food:          '#f97316',
  Freelance:     '#10b981',
  Gifts:         '#e879f9',
  Health:        '#ef4444',
  Housing:       '#8b5cf6',
  Savings:       '#14b8a6',
  Salary:        '#22c55e',
  Shopping:      '#f43f5e',
  Subscriptions: '#6366f1',
  Transport:     '#3b82f6',
  Travel:        '#0ea5e9',
  Other:         '#6b7280',
};

// ── Balance Calculation ──
const calculateBalance = (transactions) => {
  return transactions.reduce((sum, t) => {
    return t.type === 'income' ? sum + t.amount : sum - t.amount;
  }, 0);
};

const calculateTotalIncome = (transactions) => {
  return transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
};

const calculateTotalExpenses = (transactions) => {
  return transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
};

// ── Navbar Active Link ──
const setActiveNav = () => {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    }
  });
};

// ── Mobile Menu Toggle ──
const initMobileMenu = () => {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('navLinks');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      nav.classList.toggle('open');
      toggle.classList.toggle('open');
    });
  }
};

// ── Display username in nav ──
const initNavUser = () => {
  const el = document.getElementById('navUsername');
  if (el && currentUser) {
    el.textContent = currentUser.username;
  }
};

// ── CSV Export ──
const exportCSV = (transactions, currency = 'USD') => {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
  const rows = transactions.map(t => [
    t.date,
    t.type,
    t.category,
    `"${(t.description || '').replace(/"/g, '""')}"`,
    formatCurrency(t.amount, currency),
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `budget_transactions_${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

// ── Toast Notification ──
const showToast = (message, type = 'success') => {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

// ── Form Validation Helper ──
const validateField = (input, message) => {
  const errorEl = input.parentElement.querySelector('.field-error');
  if (errorEl) {
    errorEl.textContent = message || '';
    errorEl.style.display = message ? 'block' : 'none';
  }
  if (message) {
    input.classList.add('invalid');
  } else {
    input.classList.remove('invalid');
  }
  return !message;
};

// ── HTML Escaping ──
const escapeHTML = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};
