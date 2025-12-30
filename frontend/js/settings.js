// ========================================
// Settings Module
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  $('#smtpForm')?.addEventListener('submit', saveSettings);
  $('#testSmtpBtn')?.addEventListener('click', testSmtp);
  $('#accountForm')?.addEventListener('submit', changePassword);
});

async function loadSettings() {
  try {
    const settings = await app.apiRequest('/settings');
    Object.entries(settings).forEach(([key, value]) => {
      const input = document.getElementById(key);
      if (input) {
        if (input.type === 'checkbox') {
          input.checked = value === 'false'; // smtp_tls: false means skip verification
        } else {
          input.value = value || '';
        }
      }
    });
  } catch (e) {}
}

async function saveSettings(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = {};
  
  // Handle checkbox
  const tlsCheckbox = $('#smtp_tls');
  data.smtp_tls = tlsCheckbox?.checked ? 'false' : 'true';
  
  formData.forEach((value, key) => {
    if (key !== 'smtp_tls' && value) data[key] = value;
  });
  
  try {
    await app.apiRequest('/settings', { method: 'PUT', body: JSON.stringify(data) });
    app.showToast('Ayarlar kaydedildi');
  } catch (e) {}
}

async function testSmtp() {
  try {
    const result = await app.apiRequest('/settings/test-smtp', { method: 'POST' });
    app.showToast(result.message);
  } catch (e) {}
}

async function changePassword(e) {
  e.preventDefault();
  const currentPassword = $('#acc_current').value;
  const newUsername = $('#acc_username').value;
  const newPassword = $('#acc_password').value;
  
  if (!newUsername && !newPassword) {
    app.showToast('Kullanıcı adı veya şifre girin', 'warning');
    return;
  }
  
  try {
    await app.apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newUsername, newPassword })
    });
    app.showToast('Kimlik bilgileri güncellendi');
    $('#accountForm').reset();
  } catch (e) {}
}
