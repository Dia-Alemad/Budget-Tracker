/**
 * settings.js — Settings page logic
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
  let modalAction = null;

  // ── Pre-fill ──
  document.getElementById('displayName').value = username;
  document.getElementById('currency').value = settings.currency || 'USD';

  // ═══ Profile Form ═══
  document.getElementById('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const displayName = document.getElementById('displayName').value.trim();

    if (!displayName) {
      validateField(document.getElementById('displayName'), 'Display name is required');
      return;
    }
    validateField(document.getElementById('displayName'), '');

    // Note: We're not changing the actual username (that would require migrating all data)
    // This just updates the display name in settings
    const s = getUserSettings(username);
    s.displayName = displayName;
    saveUserSettings(username, s);

    showToast('Profile updated successfully', 'success');
  });

  // ═══ Password Form ═══
  document.getElementById('passwordForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmNewPassword').value;

    let valid = true;

    // Verify current password
    const users = getUsers();
    const user = users.find(u => u.username === username);

    if (!current) {
      validateField(document.getElementById('currentPassword'), 'Enter your current password');
      valid = false;
    } else if (!user || !verifyPassword(current, user.passwordHash)) {
      validateField(document.getElementById('currentPassword'), 'Incorrect current password');
      valid = false;
    } else {
      validateField(document.getElementById('currentPassword'), '');
    }

    if (!newPass) {
      validateField(document.getElementById('newPassword'), 'Enter a new password');
      valid = false;
    } else if (newPass.length < 4) {
      validateField(document.getElementById('newPassword'), 'Must be at least 4 characters');
      valid = false;
    } else {
      validateField(document.getElementById('newPassword'), '');
    }

    if (newPass !== confirm) {
      validateField(document.getElementById('confirmNewPassword'), 'Passwords do not match');
      valid = false;
    } else {
      validateField(document.getElementById('confirmNewPassword'), '');
    }

    if (!valid) return;

    // Update password
    const idx = users.findIndex(u => u.username === username);
    if (idx !== -1) {
      users[idx].passwordHash = hashPassword(newPass);
      saveUsers(users);
    }

    // Clear form
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';

    showToast('Password updated successfully', 'success');
  });

  // ═══ Currency Form ═══
  document.getElementById('currencyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const currency = document.getElementById('currency').value;
    const s = getUserSettings(username);
    s.currency = currency;
    saveUserSettings(username, s);
    showToast('Currency preference saved', 'success');
  });

  // ═══ Modal Helpers ═══
  const showModal = (title, message, action) => {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    modalAction = action;
    document.getElementById('confirmModal').classList.add('active');
  };

  const hideModal = () => {
    document.getElementById('confirmModal').classList.remove('active');
    modalAction = null;
  };

  document.getElementById('modalCancel').addEventListener('click', hideModal);
  document.getElementById('confirmModal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) hideModal();
  });

  document.getElementById('modalConfirm').addEventListener('click', () => {
    if (modalAction) modalAction();
    hideModal();
  });

  // ═══ Danger Zone Toggle ═══
  const dangerToggle = document.getElementById('btnToggleDanger');
  const dangerContent = document.getElementById('dangerContent');
  let dangerVisible = false;

  dangerToggle.addEventListener('click', () => {
    dangerVisible = !dangerVisible;
    dangerContent.style.display = dangerVisible ? 'block' : 'none';
    dangerToggle.innerHTML = dangerVisible
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg> Hide Options`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg> Show Options`;
  });

  // ═══ Clear All Data ═══
  document.getElementById('btnClearData').addEventListener('click', () => {
    showModal(
      'Clear All Data',
      'This will permanently delete all your transactions and settings. Your account will remain active. Are you sure?',
      () => {
        localStorage.removeItem(KEYS.transactions(username));
        localStorage.removeItem(KEYS.settings(username));
        saveUserSettings(username, { currency: 'USD', theme: 'light' });
        showToast('All data cleared successfully', 'success');
      }
    );
  });

  // ═══ Delete Account ═══
  document.getElementById('btnDeleteAccount').addEventListener('click', () => {
    showModal(
      'Delete Account',
      `This will permanently delete your account "${username}" and all associated data. You will be logged out. Are you sure?`,
      () => {
        // Remove user's data
        localStorage.removeItem(KEYS.transactions(username));
        localStorage.removeItem(KEYS.settings(username));

        // Remove user from users array
        const users = getUsers().filter(u => u.username !== username);
        saveUsers(users);

        // Logout
        clearSession();
        showToast('Account deleted', 'info');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      }
    );
  });
});
