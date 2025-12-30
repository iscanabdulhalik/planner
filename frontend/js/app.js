// ========================================
// App Core
// ========================================
const API_BASE = '/api';
const state = { currentTab: 'planner', theme: localStorage.getItem('theme') || 'dark', token: localStorage.getItem('auth_token') };

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  checkAuth();
});

// ========================================
// Auth
// ========================================
async function checkAuth() {
  if (!state.token) {
    showLoginScreen();
    return;
  }
  try {
    const res = await fetch(`${API_BASE}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: state.token })
    });
    if (res.ok) {
      initApp();
    } else {
      localStorage.removeItem('auth_token');
      state.token = null;
      showLoginScreen();
    }
  } catch (e) {
    showLoginScreen();
  }
}

function showLoginScreen() {
  $('.app').style.display = 'none';
  $('#loginScreen').style.display = 'flex';
  $('#loginForm').addEventListener('submit', handleLogin);
}

async function handleLogin(e) {
  e.preventDefault();
  const username = $('#loginUsername').value;
  const password = $('#loginPassword').value;
  const errorEl = $('#loginError');
  errorEl.textContent = '';
  
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      state.token = data.token;
      localStorage.setItem('auth_token', data.token);
      $('#loginScreen').style.display = 'none';
      $('.app').style.display = 'flex';
      initApp();
    } else {
      errorEl.textContent = data.error || 'Giriş başarısız';
    }
  } catch (e) {
    errorEl.textContent = 'Bağlantı hatası';
  }
}

async function logout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch (e) {}
  localStorage.removeItem('auth_token');
  state.token = null;
  location.reload();
}

function initApp() {
  $('.app').style.display = 'flex';
  initNavigation();
  initDates();
  initModal();
  loadPlannerData();
  loadSettings();
}

// ========================================
// Theme
// ========================================
function initTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  $('#themeToggle')?.addEventListener('click', toggleTheme);
  $('#themeToggleMobile')?.addEventListener('click', toggleTheme);
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('theme', state.theme);
}

// ========================================
// Navigation
// ========================================
function initNavigation() {
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      switchTab(item.dataset.tab);
      closeSidebar();
    });
  });
  $('#menuBtn')?.addEventListener('click', () => $('#sidebar')?.classList.add('open'));
  $('#sidebarClose')?.addEventListener('click', closeSidebar);
  $('#logoutBtn')?.addEventListener('click', logout);
  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && $('#sidebar')?.classList.contains('open') &&
        !$('#sidebar').contains(e.target) && !$('#menuBtn').contains(e.target)) {
      closeSidebar();
    }
  });
}

function switchTab(tab) {
  state.currentTab = tab;
  $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.tab === tab));
  $$('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${tab}`));
  if (tab === 'planner') loadPlannerData();
  else if (tab === 'reminders') loadReminders();
}

function closeSidebar() { $('#sidebar')?.classList.remove('open'); }

// ========================================
// Dates
// ========================================
function initDates() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  $('#currentDate').textContent = now.toLocaleDateString('tr-TR', opts);
}

function getTodayISO() { return new Date().toISOString().split('T')[0]; }
function formatDate(date) { return new Date(date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); }
function formatDateTime(dateStr) { return new Date(dateStr).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

// ========================================
// Modal
// ========================================
function initModal() {
  $('#modalClose')?.addEventListener('click', closeModal);
  $('#modalOverlay')?.addEventListener('click', e => { if (e.target === $('#modalOverlay')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

function openModal(title, content) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = content;
  $('#modalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  $('#modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// ========================================
// Toast
// ========================================
function showToast(message, type = 'success') {
  const icons = { success: '✓', error: '✕', warning: '!' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${message}</span>`;
  $('#toastContainer').appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 200); }, 3000);
}

// ========================================
// API
// ========================================
async function apiRequest(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${state.token}`,
        ...options.headers 
      },
      ...options
    });
    const data = await res.json();
    if (res.status === 401) {
      localStorage.removeItem('auth_token');
      location.reload();
      return;
    }
    if (!res.ok) throw new Error(data.error || 'Bir hata oluştu');
    return data;
  } catch (e) { showToast(e.message, 'error'); throw e; }
}

// ========================================
// Load All Planner Data
// ========================================
async function loadPlannerData() {
  loadTasks();
  loadGoals('weekly');
  loadGoals('monthly');
}

// ========================================
// Export
// ========================================
window.app = { openModal, closeModal, showToast, apiRequest, getTodayISO, formatDate, formatDateTime, state, logout };
