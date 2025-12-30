require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');

const db = require('./database');
const emailService = require('./services/emailService');

const authRouter = require('./routes/auth');
const tasksRouter = require('./routes/tasks');
const goalsRouter = require('./routes/goals');
const remindersRouter = require('./routes/reminders');
const settingsRouter = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware - protect API routes except auth endpoints
const authMiddleware = (req, res, next) => {
  // Skip auth for login endpoint
  if (req.path === '/api/auth/login' || req.path === '/api/auth/verify') {
    return next();
  }
  
  // Skip auth for static files
  if (!req.path.startsWith('/api/')) {
    return next();
  }
  
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Yetkilendirme gerekli' });
  }
  
  const storedToken = db.prepare('SELECT value FROM settings WHERE key = ?').get('auth_token');
  if (storedToken?.value !== token) {
    return res.status(401).json({ error: 'Geçersiz token' });
  }
  
  next();
};

app.use(authMiddleware);

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/reminders', remindersRouter);
app.use('/api/settings', settingsRouter);

// Health check (public)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Reminder cron job
cron.schedule('* * * * *', async () => {
  try {
    const now = new Date();
    const nowStr = now.toISOString().slice(0, 16).replace('T', ' ');
    const pendingReminders = db.prepare(`
      SELECT r.*, t.title as task_title, g.title as goal_title
      FROM reminders r
      LEFT JOIN tasks t ON r.task_id = t.id
      LEFT JOIN goals g ON r.goal_id = g.id
      WHERE r.sent = 0 AND datetime(r.remind_at) <= datetime(?)
    `).all(nowStr);

    if (pendingReminders.length === 0) return;

    const reminderEmail = db.prepare('SELECT value FROM settings WHERE key = ?').get('reminder_email');
    if (!reminderEmail?.value) return;

    for (const reminder of pendingReminders) {
      try {
        const title = reminder.task_title || reminder.goal_title || 'Hatırlatıcı';
        const message = reminder.message || `"${title}" için hatırlatma`;
        await emailService.sendMail(
          reminderEmail.value,
          `⏰ ${title}`,
          `<div style="font-family:Inter,sans-serif;padding:24px;background:#1a1a24;border-radius:12px;">
            <div style="background:#16161f;padding:20px;border-radius:8px;border:1px solid #27272a;">
              <h2 style="color:#3b82f6;margin:0 0 12px;">${title}</h2>
              <p style="color:#a1a1aa;margin:0;">${message}</p>
            </div>
          </div>`
        );
        db.prepare('UPDATE reminders SET sent = 1 WHERE id = ?').run(reminder.id);
        console.log(`✅ Hatırlatıcı gönderildi: ${title}`);
      } catch (err) {
        console.error(`❌ Hatırlatıcı hatası:`, err.message);
      }
    }
  } catch (error) {
    console.error('Cron error:', error.message);
  }
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Planner: http://localhost:${PORT}`);
});
