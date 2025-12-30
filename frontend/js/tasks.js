// ========================================
// Tasks Module
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  $('#addTaskBtn')?.addEventListener('click', () => showTaskModal());
  $('#completedToggle')?.addEventListener('click', function() {
    this.classList.toggle('open');
    $('#completedTasks')?.classList.toggle('hidden');
  });
});

async function loadTasks() {
  const today = app.getTodayISO();
  try {
    const tasks = await app.apiRequest(`/tasks?date=${today}`);
    renderTasks(tasks);
  } catch (e) {}
}

function renderTasks(tasks) {
  const pending = tasks.filter(t => !t.completed);
  const completed = tasks.filter(t => t.completed);

  const pendingEl = $('#pendingTasks');
  const completedEl = $('#completedTasks');

  if (pending.length) {
    pendingEl.innerHTML = pending.map(t => taskHTML(t)).join('');
  } else {
    pendingEl.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
      <p>Bugün için görev yok</p>
    </div>`;
  }

  if (completed.length) {
    completedEl.innerHTML = completed.map(t => taskHTML(t, true)).join('');
    $('#completedToggle').style.display = 'flex';
  } else {
    completedEl.innerHTML = '';
    $('#completedToggle').style.display = 'none';
  }

  attachTaskListeners();
}

function taskHTML(task, done = false) {
  const pLabels = { 2: 'Yüksek', 1: 'Orta', 0: '' };
  const pClass = { 2: 'high', 1: 'medium', 0: 'low' };
  return `
    <div class="task-item ${done ? 'completed' : ''}" data-id="${task.id}">
      <input type="checkbox" class="task-checkbox" ${done ? 'checked' : ''} data-action="toggle">
      <div class="task-content">
        <div class="task-title">${task.title}</div>
        <div class="task-meta">
          ${task.due_time ? `<span>${task.due_time.slice(0,5)}</span>` : ''}
          ${task.priority > 0 ? `<span class="priority-badge priority-${pClass[task.priority]}">${pLabels[task.priority]}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="task-action-btn" data-action="edit" title="Düzenle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button class="task-action-btn" data-action="reminder" title="Hatırlatıcı"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg></button>
        <button class="task-action-btn" data-action="delete" title="Sil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    </div>`;
}

function attachTaskListeners() {
  document.querySelectorAll('#pendingTasks .task-item, #completedTasks .task-item').forEach(item => {
    const id = item.dataset.id;
    item.querySelector('[data-action="toggle"]')?.addEventListener('change', () => toggleTask(id));
    item.querySelector('[data-action="edit"]')?.addEventListener('click', () => editTask(id));
    item.querySelector('[data-action="reminder"]')?.addEventListener('click', () => showReminderModal({ task_id: id }));
    item.querySelector('[data-action="delete"]')?.addEventListener('click', () => deleteTask(id));
  });
}

function showTaskModal(task = null) {
  const isEdit = !!task;
  const today = app.getTodayISO();
  const html = `
    <form id="taskForm">
      <div class="form-group"><label>Başlık</label><input type="text" name="title" required value="${task?.title || ''}" placeholder="Görev başlığı"></div>
      <div class="form-group"><label>Açıklama</label><textarea name="description" rows="2" placeholder="Opsiyonel">${task?.description || ''}</textarea></div>
      <div class="form-row">
        <div class="form-group"><label>Tarih</label><input type="date" name="due_date" value="${task?.due_date || today}"></div>
        <div class="form-group"><label>Saat</label><input type="time" name="due_time" value="${task?.due_time?.slice(0,5) || ''}"></div>
      </div>
      <div class="form-group"><label>Öncelik</label><select name="priority">
        <option value="0" ${task?.priority===0?'selected':''}>Normal</option>
        <option value="1" ${task?.priority===1?'selected':''}>Orta</option>
        <option value="2" ${task?.priority===2?'selected':''}>Yüksek</option>
      </select></div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="app.closeModal()">İptal</button>
        <button type="submit" class="btn btn-primary">${isEdit?'Güncelle':'Ekle'}</button>
      </div>
    </form>`;
  app.openModal(isEdit ? 'Görevi Düzenle' : 'Yeni Görev', html);
  $('#taskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.priority = parseInt(data.priority);
    try {
      if (isEdit) await app.apiRequest(`/tasks/${task.id}`, { method: 'PUT', body: JSON.stringify(data) });
      else await app.apiRequest('/tasks', { method: 'POST', body: JSON.stringify(data) });
      app.showToast(isEdit ? 'Güncellendi' : 'Eklendi');
      app.closeModal(); loadTasks();
    } catch (e) {}
  });
}

async function toggleTask(id) { await app.apiRequest(`/tasks/${id}/toggle`, { method: 'PATCH' }); loadTasks(); }
async function editTask(id) { const task = await app.apiRequest(`/tasks/${id}`); showTaskModal(task); }
async function deleteTask(id) { if (!confirm('Silmek istiyor musunuz?')) return; await app.apiRequest(`/tasks/${id}`, { method: 'DELETE' }); app.showToast('Silindi'); loadTasks(); }
