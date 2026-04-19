/**
 * auth.js — Login, Register, and Logout logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // If user is already logged in, redirect to dashboard
  const session = getSession();
  if (session && session.loggedInUser) {
    window.location.href = 'dashboard.html';
    return;
  }

  // ── Tab Switching ──
  const tabs = document.querySelectorAll('.auth-tab');
  const forms = document.querySelectorAll('.auth-form');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove('active'));
      forms.forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${target}Form`).classList.add('active');
      // Clear errors
      document.querySelectorAll('.field-error').forEach(e => {
        e.textContent = '';
        e.style.display = 'none';
      });
      document.querySelectorAll('.form-input').forEach(i => i.classList.remove('invalid'));
      document.querySelectorAll('.auth-error').forEach(e => {
        e.textContent = '';
        e.classList.remove('visible');
      });
    });
  });

  // ── Login ──
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    // Clear previous general error
    loginError.textContent = '';
    loginError.classList.remove('visible');

    let valid = true;
    if (!username) {
      validateField(document.getElementById('loginUsername'), 'Username is required');
      valid = false;
    } else {
      validateField(document.getElementById('loginUsername'), '');
    }

    if (!password) {
      validateField(document.getElementById('loginPassword'), 'Password is required');
      valid = false;
    } else {
      validateField(document.getElementById('loginPassword'), '');
    }

    if (!valid) return;

    const users = getUsers();
    const user = users.find(u => u.username === username);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      loginError.textContent = 'Invalid username or password';
      loginError.classList.add('visible');
      return;
    }

    // Success
    setSession(username);
    window.location.href = 'dashboard.html';
  });

  // ── Register ──
  const registerForm = document.getElementById('registerForm');
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirm').value;

    let valid = true;

    // Username validation
    if (!username) {
      validateField(document.getElementById('regUsername'), 'Username is required');
      valid = false;
    } else if (username.length < 3) {
      validateField(document.getElementById('regUsername'), 'Must be at least 3 characters');
      valid = false;
    } else if (!/^[a-z0-9_]+$/.test(username)) {
      validateField(document.getElementById('regUsername'), 'Only lowercase letters, numbers, and underscores');
      valid = false;
    } else {
      validateField(document.getElementById('regUsername'), '');
    }

    // Password validation
    if (!password) {
      validateField(document.getElementById('regPassword'), 'Password is required');
      valid = false;
    } else if (password.length < 4) {
      validateField(document.getElementById('regPassword'), 'Must be at least 4 characters');
      valid = false;
    } else {
      validateField(document.getElementById('regPassword'), '');
    }

    // Confirm password
    if (password !== confirmPassword) {
      validateField(document.getElementById('regConfirm'), 'Passwords do not match');
      valid = false;
    } else {
      validateField(document.getElementById('regConfirm'), '');
    }

    if (!valid) return;

    // Check if username exists
    const users = getUsers();
    if (users.find(u => u.username === username)) {
      validateField(document.getElementById('regUsername'), 'Username already taken');
      return;
    }

    // Create user
    users.push({
      username,
      passwordHash: hashPassword(password),
    });
    saveUsers(users);

    // Initialize user data
    saveUserTransactions(username, []);
    saveUserSettings(username, { currency: 'USD', theme: 'light' });

    // Auto-login
    setSession(username);
    window.location.href = 'dashboard.html';
  });

  // ── Password strength indicator ──
  const regPassword = document.getElementById('regPassword');
  const strengthBar = document.querySelector('.password-strength__bar');

  if (regPassword && strengthBar) {
    regPassword.addEventListener('input', () => {
      const val = regPassword.value;
      let strength = 0;
      if (val.length >= 4) strength++;
      if (val.length >= 8) strength++;
      if (/[A-Z]/.test(val) && /[0-9]/.test(val)) strength++;
      if (/[^A-Za-z0-9]/.test(val)) strength++;

      const widths = ['0%', '25%', '50%', '75%', '100%'];
      const colors = ['#ef4444', '#f59e0b', '#f59e0b', '#22c55e', '#22c55e'];

      strengthBar.style.width = widths[strength];
      strengthBar.style.background = colors[strength];
    });
  }
});
