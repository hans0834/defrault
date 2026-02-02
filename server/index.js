import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import db from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(join(__dirname, '..', 'client', 'dist')));
}

// ============ PROJECTS ============

// Get all projects
app.get('/api/projects', (req, res) => {
  try {
    const includeArchived = req.query.includeArchived === 'true';
    const stmt = includeArchived
      ? db.prepare('SELECT * FROM projects ORDER BY name')
      : db.prepare('SELECT * FROM projects WHERE is_archived = 0 ORDER BY name');
    const projects = stmt.all();

    // Get total tracked time for each project
    const timeStmt = db.prepare(`
      SELECT project_id, SUM(duration_seconds) as total_seconds
      FROM time_entries
      WHERE project_id IS NOT NULL
      GROUP BY project_id
    `);
    const times = timeStmt.all();
    const timeMap = Object.fromEntries(times.map(t => [t.project_id, t.total_seconds]));

    const enrichedProjects = projects.map(p => ({
      ...p,
      total_seconds: timeMap[p.id] || 0
    }));

    res.json(enrichedProjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create project
app.post('/api/projects', (req, res) => {
  try {
    const { name, description, color, budget_hours } = req.body;
    const stmt = db.prepare(`
      INSERT INTO projects (name, description, color, budget_hours)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(name, description || null, color || '#3B82F6', budget_hours || 0);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update project
app.put('/api/projects/:id', (req, res) => {
  try {
    const { name, description, color, budget_hours, is_archived } = req.body;
    const stmt = db.prepare(`
      UPDATE projects
      SET name = COALESCE(?, name),
          description = COALESCE(?, description),
          color = COALESCE(?, color),
          budget_hours = COALESCE(?, budget_hours),
          is_archived = COALESCE(?, is_archived),
          updated_at = datetime('now')
      WHERE id = ?
    `);
    stmt.run(name, description, color, budget_hours, is_archived, req.params.id);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete project
app.delete('/api/projects/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ TASKS ============

// Get all tasks (optionally filtered by project)
app.get('/api/tasks', (req, res) => {
  try {
    const { project_id, includeArchived, includeCompleted } = req.query;
    let sql = 'SELECT t.*, p.name as project_name, p.color as project_color FROM tasks t LEFT JOIN projects p ON t.project_id = p.id WHERE 1=1';
    const params = [];

    if (project_id) {
      sql += ' AND t.project_id = ?';
      params.push(project_id);
    }
    if (includeArchived !== 'true') {
      sql += ' AND t.is_archived = 0';
    }
    if (includeCompleted !== 'true') {
      sql += ' AND t.is_completed = 0';
    }
    sql += ' ORDER BY t.created_at DESC';

    const tasks = db.prepare(sql).all(...params);

    // Get total tracked time for each task
    const timeStmt = db.prepare(`
      SELECT task_id, SUM(duration_seconds) as total_seconds
      FROM time_entries
      WHERE task_id IS NOT NULL
      GROUP BY task_id
    `);
    const times = timeStmt.all();
    const timeMap = Object.fromEntries(times.map(t => [t.task_id, t.total_seconds]));

    const enrichedTasks = tasks.map(t => ({
      ...t,
      total_seconds: timeMap[t.id] || 0
    }));

    res.json(enrichedTasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create task
app.post('/api/tasks', (req, res) => {
  try {
    const { project_id, name, description, estimate_hours, budget_hours } = req.body;
    const stmt = db.prepare(`
      INSERT INTO tasks (project_id, name, description, estimate_hours, budget_hours)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(project_id || null, name, description || null, estimate_hours || 0, budget_hours || 0);
    const task = db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `).get(result.lastInsertRowid);
    res.status(201).json({ ...task, total_seconds: 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update task
app.put('/api/tasks/:id', (req, res) => {
  try {
    const { project_id, name, description, estimate_hours, budget_hours, is_completed, is_archived } = req.body;
    const stmt = db.prepare(`
      UPDATE tasks
      SET project_id = COALESCE(?, project_id),
          name = COALESCE(?, name),
          description = COALESCE(?, description),
          estimate_hours = COALESCE(?, estimate_hours),
          budget_hours = COALESCE(?, budget_hours),
          is_completed = COALESCE(?, is_completed),
          is_archived = COALESCE(?, is_archived),
          updated_at = datetime('now')
      WHERE id = ?
    `);
    stmt.run(project_id, name, description, estimate_hours, budget_hours, is_completed, is_archived, req.params.id);
    const task = db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `).get(req.params.id);
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete task
app.delete('/api/tasks/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ TIME ENTRIES ============

// Get time entries with filters
app.get('/api/time-entries', (req, res) => {
  try {
    const { project_id, task_id, start_date, end_date, limit } = req.query;
    let sql = `
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (project_id) {
      sql += ' AND te.project_id = ?';
      params.push(project_id);
    }
    if (task_id) {
      sql += ' AND te.task_id = ?';
      params.push(task_id);
    }
    if (start_date) {
      sql += ' AND te.start_time >= ?';
      params.push(start_date);
    }
    if (end_date) {
      sql += ' AND te.start_time <= ?';
      params.push(end_date);
    }

    sql += ' ORDER BY te.start_time DESC';

    if (limit) {
      sql += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const entries = db.prepare(sql).all(...params);

    // Get tags for each entry
    const tagStmt = db.prepare(`
      SELECT tet.time_entry_id, t.*
      FROM time_entry_tags tet
      JOIN tags t ON tet.tag_id = t.id
    `);
    const allTags = tagStmt.all();
    const tagMap = {};
    allTags.forEach(t => {
      if (!tagMap[t.time_entry_id]) tagMap[t.time_entry_id] = [];
      tagMap[t.time_entry_id].push({ id: t.id, name: t.name, color: t.color });
    });

    const enrichedEntries = entries.map(e => ({
      ...e,
      tags: tagMap[e.id] || []
    }));

    res.json(enrichedEntries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get currently running entry
app.get('/api/time-entries/current', (req, res) => {
  try {
    const entry = db.prepare(`
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.is_running = 1
      LIMIT 1
    `).get();

    if (entry) {
      const tags = db.prepare(`
        SELECT t.* FROM tags t
        JOIN time_entry_tags tet ON t.id = tet.tag_id
        WHERE tet.time_entry_id = ?
      `).all(entry.id);
      entry.tags = tags;
    }

    res.json(entry || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start timer
app.post('/api/time-entries/start', (req, res) => {
  try {
    const { project_id, task_id, description, tag_ids } = req.body;

    // Stop any currently running timer
    const running = db.prepare('SELECT * FROM time_entries WHERE is_running = 1').get();
    if (running) {
      const endTime = new Date().toISOString();
      const duration = Math.floor((new Date(endTime) - new Date(running.start_time)) / 1000);
      db.prepare(`
        UPDATE time_entries
        SET is_running = 0, end_time = ?, duration_seconds = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(endTime, duration, running.id);
    }

    // Start new timer
    const startTime = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO time_entries (project_id, task_id, description, start_time, is_running)
      VALUES (?, ?, ?, ?, 1)
    `);
    const result = stmt.run(project_id || null, task_id || null, description || '', startTime);

    // Add tags
    if (tag_ids && tag_ids.length > 0) {
      const tagStmt = db.prepare('INSERT INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)');
      tag_ids.forEach(tagId => tagStmt.run(result.lastInsertRowid, tagId));
    }

    const entry = db.prepare(`
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.id = ?
    `).get(result.lastInsertRowid);

    const tags = db.prepare(`
      SELECT t.* FROM tags t
      JOIN time_entry_tags tet ON t.id = tet.tag_id
      WHERE tet.time_entry_id = ?
    `).all(entry.id);
    entry.tags = tags;

    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Stop timer
app.post('/api/time-entries/stop', (req, res) => {
  try {
    const running = db.prepare('SELECT * FROM time_entries WHERE is_running = 1').get();
    if (!running) {
      return res.status(404).json({ error: 'No running timer' });
    }

    const endTime = new Date().toISOString();
    const duration = Math.floor((new Date(endTime) - new Date(running.start_time)) / 1000);

    db.prepare(`
      UPDATE time_entries
      SET is_running = 0, end_time = ?, duration_seconds = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(endTime, duration, running.id);

    const entry = db.prepare(`
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.id = ?
    `).get(running.id);

    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create manual time entry
app.post('/api/time-entries', (req, res) => {
  try {
    const { project_id, task_id, description, start_time, end_time, duration_seconds, tag_ids } = req.body;

    let duration = duration_seconds;
    if (!duration && start_time && end_time) {
      duration = Math.floor((new Date(end_time) - new Date(start_time)) / 1000);
    }

    const stmt = db.prepare(`
      INSERT INTO time_entries (project_id, task_id, description, start_time, end_time, duration_seconds, is_running)
      VALUES (?, ?, ?, ?, ?, ?, 0)
    `);
    const result = stmt.run(
      project_id || null,
      task_id || null,
      description || '',
      start_time,
      end_time || null,
      duration || 0
    );

    // Add tags
    if (tag_ids && tag_ids.length > 0) {
      const tagStmt = db.prepare('INSERT INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)');
      tag_ids.forEach(tagId => tagStmt.run(result.lastInsertRowid, tagId));
    }

    const entry = db.prepare(`
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update time entry
app.put('/api/time-entries/:id', (req, res) => {
  try {
    const { project_id, task_id, description, start_time, end_time, duration_seconds, tag_ids } = req.body;

    let duration = duration_seconds;
    if (start_time && end_time) {
      duration = Math.floor((new Date(end_time) - new Date(start_time)) / 1000);
    }

    const stmt = db.prepare(`
      UPDATE time_entries
      SET project_id = COALESCE(?, project_id),
          task_id = COALESCE(?, task_id),
          description = COALESCE(?, description),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          duration_seconds = COALESCE(?, duration_seconds),
          updated_at = datetime('now')
      WHERE id = ?
    `);
    stmt.run(project_id, task_id, description, start_time, end_time, duration, req.params.id);

    // Update tags if provided
    if (tag_ids !== undefined) {
      db.prepare('DELETE FROM time_entry_tags WHERE time_entry_id = ?').run(req.params.id);
      if (tag_ids.length > 0) {
        const tagStmt = db.prepare('INSERT INTO time_entry_tags (time_entry_id, tag_id) VALUES (?, ?)');
        tag_ids.forEach(tagId => tagStmt.run(req.params.id, tagId));
      }
    }

    const entry = db.prepare(`
      SELECT te.*,
             p.name as project_name, p.color as project_color,
             t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.id = ?
    `).get(req.params.id);

    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete time entry
app.delete('/api/time-entries/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM time_entries WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ TAGS ============

// Get all tags
app.get('/api/tags', (req, res) => {
  try {
    const tags = db.prepare('SELECT * FROM tags ORDER BY name').all();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create tag
app.post('/api/tags', (req, res) => {
  try {
    const { name, color } = req.body;
    const stmt = db.prepare('INSERT INTO tags (name, color) VALUES (?, ?)');
    const result = stmt.run(name, color || '#6B7280');
    const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(tag);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update tag
app.put('/api/tags/:id', (req, res) => {
  try {
    const { name, color } = req.body;
    db.prepare('UPDATE tags SET name = COALESCE(?, name), color = COALESCE(?, color) WHERE id = ?')
      .run(name, color, req.params.id);
    const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(req.params.id);
    res.json(tag);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete tag
app.delete('/api/tags/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ REPORTS & STATS ============

// Get daily summary
app.get('/api/reports/daily', (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const startOfDay = `${targetDate}T00:00:00.000Z`;
    const endOfDay = `${targetDate}T23:59:59.999Z`;

    // Get total time for the day
    const totalTime = db.prepare(`
      SELECT SUM(duration_seconds) as total
      FROM time_entries
      WHERE start_time >= ? AND start_time <= ?
    `).get(startOfDay, endOfDay);

    // Get time by project
    const byProject = db.prepare(`
      SELECT p.id, p.name, p.color, SUM(te.duration_seconds) as total_seconds
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      WHERE te.start_time >= ? AND te.start_time <= ?
      GROUP BY p.id
      ORDER BY total_seconds DESC
    `).all(startOfDay, endOfDay);

    // Get entries for the day
    const entries = db.prepare(`
      SELECT te.*, p.name as project_name, p.color as project_color, t.name as task_name
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.start_time >= ? AND te.start_time <= ?
      ORDER BY te.start_time DESC
    `).all(startOfDay, endOfDay);

    // Get daily goal
    const goal = db.prepare('SELECT * FROM daily_goals WHERE date = ?').get(targetDate);

    res.json({
      date: targetDate,
      total_seconds: totalTime?.total || 0,
      by_project: byProject,
      entries,
      goal
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get weekly summary
app.get('/api/reports/weekly', (req, res) => {
  try {
    const { start_date } = req.query;
    let startOfWeek;

    if (start_date) {
      startOfWeek = start_date;
    } else {
      const now = new Date();
      const dayOfWeek = now.getDay();
      const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      startOfWeek = new Date(now.setDate(diff)).toISOString().split('T')[0];
    }

    const endOfWeek = new Date(new Date(startOfWeek).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Get daily totals
    const dailyTotals = db.prepare(`
      SELECT date(start_time) as date, SUM(duration_seconds) as total_seconds
      FROM time_entries
      WHERE date(start_time) >= ? AND date(start_time) <= ?
      GROUP BY date(start_time)
      ORDER BY date
    `).all(startOfWeek, endOfWeek);

    // Get time by project
    const byProject = db.prepare(`
      SELECT p.id, p.name, p.color, p.budget_hours, SUM(te.duration_seconds) as total_seconds
      FROM time_entries te
      LEFT JOIN projects p ON te.project_id = p.id
      WHERE date(te.start_time) >= ? AND date(te.start_time) <= ?
      GROUP BY p.id
      ORDER BY total_seconds DESC
    `).all(startOfWeek, endOfWeek);

    // Total for the week
    const weekTotal = dailyTotals.reduce((sum, d) => sum + d.total_seconds, 0);

    res.json({
      start_date: startOfWeek,
      end_date: endOfWeek,
      total_seconds: weekTotal,
      daily_totals: dailyTotals,
      by_project: byProject
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get project report
app.get('/api/reports/project/:id', (req, res) => {
  try {
    const projectId = req.params.id;

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Total time tracked
    const totalTime = db.prepare(`
      SELECT SUM(duration_seconds) as total
      FROM time_entries
      WHERE project_id = ?
    `).get(projectId);

    // Time by task
    const byTask = db.prepare(`
      SELECT t.id, t.name, t.estimate_hours, t.budget_hours, t.is_completed,
             SUM(te.duration_seconds) as total_seconds
      FROM tasks t
      LEFT JOIN time_entries te ON t.id = te.task_id
      WHERE t.project_id = ?
      GROUP BY t.id
      ORDER BY total_seconds DESC
    `).all(projectId);

    // Recent entries
    const recentEntries = db.prepare(`
      SELECT te.*, t.name as task_name
      FROM time_entries te
      LEFT JOIN tasks t ON te.task_id = t.id
      WHERE te.project_id = ?
      ORDER BY te.start_time DESC
      LIMIT 20
    `).all(projectId);

    // Budget status
    const budgetHours = project.budget_hours || 0;
    const totalHours = (totalTime?.total || 0) / 3600;
    const remainingHours = Math.max(0, budgetHours - totalHours);
    const percentUsed = budgetHours > 0 ? (totalHours / budgetHours) * 100 : 0;

    res.json({
      project,
      total_seconds: totalTime?.total || 0,
      budget_hours: budgetHours,
      remaining_hours: remainingHours,
      percent_used: percentUsed,
      by_task: byTask,
      recent_entries: recentEntries
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ DAILY GOALS ============

app.get('/api/daily-goals/:date', (req, res) => {
  try {
    const goal = db.prepare('SELECT * FROM daily_goals WHERE date = ?').get(req.params.date);
    res.json(goal || { date: req.params.date, target_hours: 8, notes: null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/daily-goals/:date', (req, res) => {
  try {
    const { target_hours, notes } = req.body;
    const existing = db.prepare('SELECT * FROM daily_goals WHERE date = ?').get(req.params.date);

    if (existing) {
      db.prepare('UPDATE daily_goals SET target_hours = ?, notes = ? WHERE date = ?')
        .run(target_hours || 8, notes || null, req.params.date);
    } else {
      db.prepare('INSERT INTO daily_goals (date, target_hours, notes) VALUES (?, ?, ?)')
        .run(req.params.date, target_hours || 8, notes || null);
    }

    const goal = db.prepare('SELECT * FROM daily_goals WHERE date = ?').get(req.params.date);
    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Catch-all for SPA in production
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(join(__dirname, '..', 'client', 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`TimeTracker server running on http://localhost:${PORT}`);
});
