// ========================================
// Goals Module
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  $('#addWeeklyGoalBtn')?.addEventListener('click', () => showGoalModal('weekly'));
  $('#addMonthlyGoalBtn')?.addEventListener('click', () => showGoalModal('monthly'));
});

async function loadGoals(type) {
  try {
    const goals = await app.apiRequest(`/goals?type=${type}`);
    renderGoals(goals, type);
  } catch (e) {}
}

function renderGoals(goals, type) {
  const container = $('#' + (type === 'weekly' ? 'weeklyGoals' : 'monthlyGoals'));
  if (!goals.length) {
    container.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
      <p>Henüz hedef yok</p>
    </div>`;
    return;
  }
  container.innerHTML = goals.map(g => goalHTML(g)).join('');
  attachGoalListeners(type);
}

function goalHTML(goal) {
  const dates = [];
  if (goal.start_date) dates.push(app.formatDate(goal.start_date));
  if (goal.end_date) dates.push(app.formatDate(goal.end_date));
  return `
    <div class="goal-card ${goal.completed ? 'completed' : ''}" data-id="${goal.id}" data-type="${goal.type}">
      <div class="goal-header">
        <h3 class="goal-title">${goal.title}</h3>
        <div class="goal-actions">
          <button class="task-action-btn" data-action="edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="task-action-btn" data-action="delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
        </div>
      </div>
      ${dates.length ? `<div class="goal-dates">${dates.join(' → ')}</div>` : ''}
      <div class="progress-container">
        <div class="progress-header"><span class="progress-label">İlerleme</span><span class="progress-value">${goal.progress}%</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width: ${goal.progress}%"></div></div>
        <input type="range" class="progress-input" min="0" max="100" value="${goal.progress}" data-action="progress">
      </div>
    </div>`;
}

function attachGoalListeners(type) {
  const containerId = type === 'weekly' ? 'weeklyGoals' : 'monthlyGoals';
  document.querySelectorAll(`#${containerId} .goal-card`).forEach(card => {
    const id = card.dataset.id;
    const t = card.dataset.type;
    card.querySelector('[data-action="edit"]')?.addEventListener('click', () => editGoal(id));
    card.querySelector('[data-action="delete"]')?.addEventListener('click', () => deleteGoal(id, t));
    card.querySelector('[data-action="progress"]')?.addEventListener('change', (e) => updateProgress(id, e.target.value, t));
  });
}

function showGoalModal(type, goal = null) {
  const isEdit = !!goal;
  const now = new Date();
  let startDate = goal?.start_date || now.toISOString().split('T')[0];
  let endDate = goal?.end_date || '';
  if (!isEdit) {
    const end = new Date(now);
    end.setDate(end.getDate() + (type === 'weekly' ? 7 : 30));
    endDate = end.toISOString().split('T')[0];
  }
  const html = `
    <form id="goalForm">
      <div class="form-group"><label>Başlık</label><input type="text" name="title" required value="${goal?.title || ''}" placeholder="Hedef başlığı"></div>
      <div class="form-row">
        <div class="form-group"><label>Başlangıç</label><input type="date" name="start_date" value="${startDate}"></div>
        <div class="form-group"><label>Bitiş</label><input type="date" name="end_date" value="${endDate}"></div>
      </div>
      <input type="hidden" name="type" value="${type}">
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="app.closeModal()">İptal</button>
        <button type="submit" class="btn btn-primary">${isEdit?'Güncelle':'Ekle'}</button>
      </div>
    </form>`;
  const title = isEdit ? 'Hedefi Düzenle' : (type === 'weekly' ? 'Haftalık Hedef' : 'Aylık Hedef');
  app.openModal(title, html);
  $('#goalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      if (isEdit) await app.apiRequest(`/goals/${goal.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await app.apiRequest('/goals', { method: 'POST', body: JSON.stringify(data) });
      app.showToast(isEdit ? 'Güncellendi' : 'Eklendi');
      app.closeModal(); loadGoals(type);
    } catch (e) {}
  });
}

async function editGoal(id) { const goal = await app.apiRequest(`/goals/${id}`); showGoalModal(goal.type, goal); }
async function deleteGoal(id, type) { if (!confirm('Silmek istiyor musunuz?')) return; await app.apiRequest(`/goals/${id}`, { method: 'DELETE' }); app.showToast('Silindi'); loadGoals(type); }
async function updateProgress(id, progress, type) { await app.apiRequest(`/goals/${id}/progress`, { method: 'PATCH', body: JSON.stringify({ progress: parseInt(progress) }) }); loadGoals(type); }
