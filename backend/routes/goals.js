const express = require('express');
const db = require('../database');
const router = express.Router();

// GET all goals
router.get('/', (req, res) => {
  try {
    const { type, completed } = req.query;
    let sql = 'SELECT * FROM goals';
    const params = [];
    const conditions = [];

    if (type) {
      conditions.push('type = ?');
      params.push(type);
    }
    if (completed !== undefined) {
      conditions.push('completed = ?');
      params.push(completed === 'true' ? 1 : 0);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY end_date ASC, created_at DESC';

    const goals = db.prepare(sql).all(...params);
    res.json(goals);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single goal
router.get('/:id', (req, res) => {
  try {
    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    if (!goal) {
      return res.status(404).json({ error: 'Hedef bulunamadı' });
    }
    res.json(goal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE goal
router.post('/', (req, res) => {
  try {
    const { title, type, start_date, end_date } = req.body;
    if (!title || !type) {
      return res.status(400).json({ error: 'Başlık ve tür gerekli' });
    }

    const result = db.prepare(`
      INSERT INTO goals (title, type, start_date, end_date)
      VALUES (?, ?, ?, ?)
    `).run(title, type, start_date || null, end_date || null);

    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE goal
router.put('/:id', (req, res) => {
  try {
    const { title, type, start_date, end_date, progress, completed } = req.body;
    
    const existing = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Hedef bulunamadı' });
    }

    db.prepare(`
      UPDATE goals 
      SET title = ?, type = ?, start_date = ?, end_date = ?, progress = ?, completed = ?
      WHERE id = ?
    `).run(
      title ?? existing.title,
      type ?? existing.type,
      start_date ?? existing.start_date,
      end_date ?? existing.end_date,
      progress ?? existing.progress,
      completed ?? existing.completed,
      req.params.id
    );

    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    res.json(goal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE goal
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Hedef bulunamadı' });
    }
    res.json({ message: 'Hedef silindi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update progress
router.patch('/:id/progress', (req, res) => {
  try {
    const { progress } = req.body;
    if (progress === undefined || progress < 0 || progress > 100) {
      return res.status(400).json({ error: 'İlerleme 0-100 arası olmalı' });
    }

    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    if (!goal) {
      return res.status(404).json({ error: 'Hedef bulunamadı' });
    }

    const completed = progress >= 100 ? 1 : 0;
    db.prepare('UPDATE goals SET progress = ?, completed = ? WHERE id = ?').run(
      progress,
      completed,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
