/**
 * settings.js — Settings page logic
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

  const settings = await getUserSettings();
  let modalAction = null;

  // ── Pre-fill ──
  document.getElementById('displayName').value = username;
  document.getElementById('currency').value = settings.currency || 'USD';

  // ═══ Profile Form ═══
  document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = document.getElementById('displayName').value.trim();

    if (!displayName) {
      validateField(document.getElementById('displayName'), 'Display name is required');
      return;
    }
    validateField(document.getElementById('displayName'), '');

    await API.put('/api/settings', { displayName });
    showToast('Profile updated successfully', 'success');
  });

  // ═══ Password Form ═══
  document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmNewPassword').value;

    let valid = true;

    const currentPasswordInput = document.getElementById('currentPassword');

    if (!current) {
      validateField(currentPasswordInput, 'Enter your current password');
      valid = false;
    } else {
      validateField(currentPasswordInput, '');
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

    const res = await API.put('/api/settings/password', {
      currentPassword: current,
      newPassword: newPass,
    });

    if (!res.success) {
      validateField(currentPasswordInput, res.message || 'Incorrect current password');
      return;
    }

    // Clear form
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmNewPassword').value = '';

    showToast('Password updated successfully', 'success');
  });

  // ═══ Currency Form ═══
  document.getElementById('currencyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currency = document.getElementById('currency').value;
    await API.put('/api/settings', { currency });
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

  document.getElementById('modalConfirm').addEventListener('click', async () => {
    if (modalAction) await modalAction();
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
      async () => {
        await API.delete('/api/settings/data');
        showToast('All data cleared successfully', 'success');
      }
    );
  });

  // ═══ Delete Account ═══
  document.getElementById('btnDeleteAccount').addEventListener('click', () => {
    showModal(
      'Delete Account',
      `This will permanently delete your account "${username}" and all associated data. You will be logged out. Are you sure?`,
      async () => {
        await API.delete('/api/settings/account');
        showToast('Account deleted', 'info');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      }
    );
  });
});
