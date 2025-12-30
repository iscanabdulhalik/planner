// ========================================
// Reminders Module
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  $('#addReminderBtn')?.addEventListener('click', () => showReminderModal());
});

async function loadReminders() {
  try {
    const reminders = await app.apiRequest('/reminders');
    renderReminders(reminders);
  } catch (e) {}
}

function renderReminders(reminders) {
  const container = $('#remindersList');
  if (!reminders.length) {
    container.innerHTML = `<div class="empty-state" style="padding:48px;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
      <p style="margin-top:16px;">Henüz hatırlatıcı yok</p>
    </div>`;
    return;
  }
  container.innerHTML = reminders.map(r => reminderHTML(r)).join('');
  container.querySelectorAll('.reminder-item').forEach(item => {
    const id = item.dataset.id;
    item.querySelector('[data-action="delete"]')?.addEventListener('click', () => deleteReminder(id));
  });
}

function reminderHTML(r) {
  const title = r.task_title || r.goal_title || r.message || 'Hatırlatıcı';
  const icon = r.sent 
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>';
  return `
    <div class="reminder-item ${r.sent ? 'sent' : ''}" data-id="${r.id}">
      <span class="reminder-icon">${icon}</span>
      <div class="reminder-content">
        <div class="reminder-title">${title}</div>
        <div class="reminder-time">${app.formatDateTime(r.remind_at)}</div>
      </div>
      <span class="reminder-status ${r.sent ? 'sent' : 'pending'}">${r.sent ? 'Gönderildi' : 'Bekliyor'}</span>
      <button class="task-action-btn" data-action="delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
    </div>`;
}

function showReminderModal(opts = {}) {
  const now = new Date();
  now.setMinutes(now.getMinutes() + 30);
  const defaultTime = now.toISOString().slice(0, 16);
  const html = `
    <form id="reminderForm">
      <div class="form-group"><label>Hatırlatma Zamanı</label><input type="datetime-local" name="remind_at" required value="${defaultTime}"></div>
      <div class="form-group"><label>Mesaj</label><textarea name="message" rows="2" placeholder="Hatırlatma mesajı"></textarea></div>
      ${opts.task_id ? `<input type="hidden" name="task_id" value="${opts.task_id}">` : ''}
      ${opts.goal_id ? `<input type="hidden" name="goal_id" value="${opts.goal_id}">` : ''}
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="app.closeModal()">İptal</button>
        <button type="submit" class="btn btn-primary">Ekle</button>
      </div>
    </form>`;
  app.openModal('Hatırlatıcı Ekle', html);
  $('#reminderForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      await app.apiRequest('/reminders', { method: 'POST', body: JSON.stringify(data) });
      app.showToast('Hatırlatıcı eklendi');
      app.closeModal();
      loadReminders();
    } catch (e) {}
  });
}

async function deleteReminder(id) {
  if (!confirm('Silmek istiyor musunuz?')) return;
  await app.apiRequest(`/reminders/${id}`, { method: 'DELETE' });
  app.showToast('Silindi');
  loadReminders();
}
