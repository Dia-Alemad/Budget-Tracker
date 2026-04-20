/**
 * utils.js — Shared utility functions for Budget Tracker
 */

// ── Storage Keys ──
const KEYS = {
  USERS: 'budgetapp_users',
  SESSION: 'budgetapp_session',
  transactions: (user) => `budgetapp_${user}_transactions`,
  settings: (user) => `budgetapp_${user}_settings`,
};

// ── Data Helpers ──
const loadData = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveData = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// ── Session ──
const getSession = () => {
  try {
    const raw = sessionStorage.getItem(KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setSession = (username) => {
  sessionStorage.setItem(KEYS.SESSION, JSON.stringify({ loggedInUser: username }));
};

const clearSession = () => {
  sessionStorage.removeItem(KEYS.SESSION);
};

const requireAuth = () => {
  const session = getSession();
  if (!session || !session.loggedInUser) {
    window.location.href = 'index.html';
    return null;
  }
  return session.loggedInUser;
};

// ── User Helpers ──
const getUsers = () => loadData(KEYS.USERS) || [];

const saveUsers = (users) => saveData(KEYS.USERS, users);

const hashPassword = (password) => btoa(unescape(encodeURIComponent(password)));

const verifyPassword = (password, hash) => hashPassword(password) === hash;

// ── Transaction Helpers ──
const getUserTransactions = (username) => loadData(KEYS.transactions(username)) || [];

const saveUserTransactions = (username, transactions) => saveData(KEYS.transactions(username), transactions);

// ── Settings Helpers ──
const getUserSettings = (username) => loadData(KEYS.settings(username)) || { currency: 'USD', theme: 'light' };

const saveUserSettings = (username, settings) => saveData(KEYS.settings(username), settings);

// ── ID Generator ──
const generateId = () => {
  return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  );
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

// ── Logout ──
const logout = () => {
  clearSession();
  window.location.href = 'index.html';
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
  const session = getSession();
  const el = document.getElementById('navUsername');
  if (el && session) {
    el.textContent = session.loggedInUser;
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
