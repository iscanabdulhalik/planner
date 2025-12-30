const express = require('express');
const db = require('../database');
const router = express.Router();

// GET all tasks
router.get('/', (req, res) => {
  try {
    const { date, completed } = req.query;
    let sql = 'SELECT * FROM tasks';
    const params = [];
    const conditions = [];

    if (date) {
      conditions.push('due_date = ?');
      params.push(date);
    }
    if (completed !== undefined) {
      conditions.push('completed = ?');
      params.push(completed === 'true' ? 1 : 0);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY priority DESC, due_time ASC, created_at DESC';

    const tasks = db.prepare(sql).all(...params);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single task
router.get('/:id', (req, res) => {
  try {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Görev bulunamadı' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE task
router.post('/', (req, res) => {
  try {
    const { title, description, due_date, due_time, priority } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Başlık gerekli' });
    }

    const result = db.prepare(`
      INSERT INTO tasks (title, description, due_date, due_time, priority)
      VALUES (?, ?, ?, ?, ?)
    `).run(title, description || null, due_date || null, due_time || null, priority || 0);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE task
router.put('/:id', (req, res) => {
  try {
    const { title, description, due_date, due_time, completed, priority } = req.body;
    
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Görev bulunamadı' });
    }

    db.prepare(`
      UPDATE tasks 
      SET title = ?, description = ?, due_date = ?, due_time = ?, completed = ?, priority = ?
      WHERE id = ?
    `).run(
      title ?? existing.title,
      description ?? existing.description,
      due_date ?? existing.due_date,
      due_time ?? existing.due_time,
      completed ?? existing.completed,
      priority ?? existing.priority,
      req.params.id
    );

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE task
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Görev bulunamadı' });
    }
    res.json({ message: 'Görev silindi' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle task completion
router.patch('/:id/toggle', (req, res) => {
  try {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Görev bulunamadı' });
    }

    db.prepare('UPDATE tasks SET completed = ? WHERE id = ?').run(
      task.completed ? 0 : 1,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
