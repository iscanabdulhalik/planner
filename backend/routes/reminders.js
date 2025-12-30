const express = require('express');
const db = require('../database');
const router = express.Router();

// GET all reminders
router.get('/', (req, res) => {
  try {
    const { sent } = req.query;
    let sql = `
      SELECT r.*, t.title as task_title, g.title as goal_title
      FROM reminders r
      LEFT JOIN tasks t ON r.task_id = t.id
      LEFT JOIN goals g ON r.goal_id = g.id
    `;
    const params = [];

    if (sent !== undefined) {
      sql += ' WHERE r.sent = ?';
      params.push(sent === 'true' ? 1 : 0);
    }
    sql += ' ORDER BY r.remind_at ASC';

    const reminders = db.prepare(sql).all(...params);
    res.json(reminders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single reminder
router.get('/:id', (req, res) => {
  try {
    const reminder = db.prepare(`
      SELECT r.*, t.title as task_title, g.title as goal_title
      FROM reminders r
      LEFT JOIN tasks t ON r.task_id = t.id
      LEFT JOIN goals g ON r.goal_id = g.id
      WHERE r.id = ?
    `).get(req.params.id);
    
    if (!reminder) {
      return res.status(404).json({ error: 'Hatırlatıcı bulunamadı' });
    }
    res.json(reminder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE reminder
router.post('/', (req, res) => {
  try {
    const { task_id, goal_id, remind_at, message } = req.body;
    if (!remind_at) {
      return res.status(400).json({ error: 'Hatırlatma zamanı gerekli' });
    }
    if (!task_id && !goal_id && !message) {
      return res.status(400).json({ error: 'Görev, hedef veya mesaj gerekli' });
    }

    const result = db.prepare(`
      INSERT INTO reminders (task_id, goal_id, remind_at, message)
      VALUES (?, ?, ?, ?)
    `).run(task_id || null, goal_id || null, remind_at, message || null);

    const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE reminder
router.put('/:id', (req, res) => {
  try {
    const { task_id, goal_id, remind_at, message, sent } = req.body;
    
    const existing = db.prepare('SELECT * FROM reminders WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Hatırlatıcı bulunamadı' });
    }

    db.prepare(`
      UPDATE reminders 
      SET task_id = ?, goal_id = ?, remind_at = ?, message = ?, sent = ?
      WHERE id = ?
    `).run(
      task_id ?? existing.task_id,
      goal_id ?? existing.goal_id,
      remind_at ?? existing.remind_at,
      message ?? existing.message,
      sent ?? existing.sent,
      req.params.id
    );

    const reminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(req.params.id);
    res.json(reminder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE reminder
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM reminders WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Hatırlatıcı bulunamadı' });
    }
    res.json({ message: 'Hatırlatıcı silindi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
