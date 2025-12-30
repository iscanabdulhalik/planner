const express = require('express');
const db = require('../database');
const emailService = require('../services/emailService');
const router = express.Router();

// GET all settings
router.get('/', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings').all();
    const result = {};
    settings.forEach(s => {
      if (s.key === 'smtp_pass' || s.key === 'auth_password') {
        result[s.key] = s.value ? '********' : '';
      } else {
        result[s.key] = s.value;
      }
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE settings
router.put('/', (req, res) => {
  try {
    const allowedKeys = [
      'smtp_host',
      'smtp_port',
      'smtp_user',
      'smtp_pass',
      'smtp_from',
      'smtp_secure',
      'smtp_tls',
      'reminder_email',
      'theme',
      'auth_username',
      'auth_password'
    ];

    const stmt = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    const updates = db.transaction(() => {
      for (const [key, value] of Object.entries(req.body)) {
        if (allowedKeys.includes(key)) {
          stmt.run(key, value);
        }
      }
    });

    updates();
    emailService.loadConfig();
    res.json({ message: 'Ayarlar güncellendi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test SMTP
router.post('/test-smtp', async (req, res) => {
  try {
    await emailService.loadConfig();
    await emailService.testConnection();
    const reminderEmail = db.prepare('SELECT value FROM settings WHERE key = ?').get('reminder_email');
    if (reminderEmail?.value) {
      await emailService.sendMail(
        reminderEmail.value,
        '📋 Planner Test',
        '<div style="font-family:sans-serif;padding:20px;"><h2 style="color:#3b82f6;">✅ SMTP Başarılı!</h2><p>Hatırlatıcılar bu adrese gönderilecek.</p></div>'
      );
      res.json({ message: 'Test e-postası gönderildi', email: reminderEmail.value });
    } else {
      res.json({ message: 'SMTP bağlantısı başarılı' });
    }
  } catch (error) {
    res.status(500).json({ error: 'SMTP hatası: ' + error.message });
  }
});

module.exports = router;
