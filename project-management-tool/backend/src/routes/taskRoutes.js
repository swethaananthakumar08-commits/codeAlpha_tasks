const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

const STATUS_MAP = {
  todo: 'todo',
  'to do': 'todo',
  in_progress: 'in_progress',
  'in progress': 'in_progress',
  completed: 'completed',
};

const PRIORITY_MAP = {
  low: 'low',
  medium: 'medium',
  high: 'high',
};

function normalizeStatus(value) {
  if (value === undefined || value === null || value === '') return 'todo';
  const key = String(value).trim().toLowerCase();
  return STATUS_MAP[key] || null;
}

function normalizePriority(value) {
  if (value === undefined || value === null || value === '') return 'medium';
  const key = String(value).trim().toLowerCase();
  return PRIORITY_MAP[key] || null;
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatTaskRow(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    projectName: row.project_name || '',
    title: row.title,
    description: row.description || '',
    assignedTo: row.assigned_to,
    assigneeName: row.assignee_name || '',
    assigneeInitials: getInitials(row.assignee_name || row.creator_name),
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date || '',
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function fetchTaskById(taskId) {
  return db
    .prepare(
      `
      SELECT
        t.*,
        p.name AS project_name,
        assignee.name AS assignee_name,
        creator.name AS creator_name
      FROM tasks t
      INNER JOIN projects p ON p.id = t.project_id
      LEFT JOIN users assignee ON assignee.id = t.assigned_to
      INNER JOIN users creator ON creator.id = t.created_by
      WHERE t.id = ?
    `
    )
    .get(taskId);
}

function userCanAccessProject(projectId, userId) {
  const row = db
    .prepare(
      `
      SELECT p.id
      FROM projects p
      WHERE p.id = ?
        AND (
          p.owner_id = ?
          OR EXISTS (
            SELECT 1 FROM project_members pm
            WHERE pm.project_id = p.id AND pm.user_id = ?
          )
        )
    `
    )
    .get(projectId, userId, userId);

  return Boolean(row);
}

function resolveOrCreateDefaultProject(userId) {
  const existing = db
    .prepare(
      `
      SELECT p.id
      FROM projects p
      WHERE p.owner_id = ?
        OR EXISTS (
          SELECT 1 FROM project_members pm
          WHERE pm.project_id = p.id AND pm.user_id = ?
        )
      ORDER BY p.id ASC
      LIMIT 1
    `
    )
    .get(userId, userId);

  if (existing) {
    return existing.id;
  }

  const createDefaultTx = db.transaction(() => {
    const inserted = db
      .prepare('INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)')
      .run('My Workspace', 'Default project workspace for your tasks', userId);

    const newProjectId = Number(inserted.lastInsertRowid);

    db.prepare(
      'INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)'
    ).run(newProjectId, userId, 'owner');

    return newProjectId;
  });

  return createDefaultTx();
}

/**
 * GET /api/tasks
 * Fetches all tasks associated with the authenticated user's projects or account.
 */
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;

    const rows = db
      .prepare(
        `
        SELECT DISTINCT
          t.*,
          p.name AS project_name,
          assignee.name AS assignee_name,
          creator.name AS creator_name
        FROM tasks t
        INNER JOIN projects p ON p.id = t.project_id
        LEFT JOIN users assignee ON assignee.id = t.assigned_to
        INNER JOIN users creator ON creator.id = t.created_by
        WHERE t.created_by = ?
          OR t.assigned_to = ?
          OR p.owner_id = ?
          OR EXISTS (
            SELECT 1 FROM project_members pm
            WHERE pm.project_id = p.id AND pm.user_id = ?
          )
        ORDER BY t.created_at DESC, t.id DESC
      `
      )
      .all(userId, userId, userId, userId);

    return res.status(200).json({
      tasks: rows.map(formatTaskRow),
    });
  } catch (error) {
    console.error('[TaskRoutes] Failed to fetch tasks:', error.message);
    return res.status(500).json({
      error: 'Unable to load tasks.',
    });
  }
});

/**
 * POST /api/tasks
 * Creates a task in SQLite associated with a project and the authenticated user.
 */
router.post('/', (req, res) => {
  try {
    const userId = req.user.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const dueDate =
      typeof body.dueDate === 'string' && body.dueDate.trim()
        ? body.dueDate.trim()
        : typeof body.due_date === 'string' && body.due_date.trim()
          ? body.due_date.trim()
          : null;

    if (!title) {
      return res.status(400).json({
        error: 'Task title is required.',
      });
    }

    const status = normalizeStatus(body.status);
    if (!status) {
      return res.status(400).json({
        error: 'Invalid task status. Expected todo, in_progress, or completed.',
      });
    }

    const priority = normalizePriority(body.priority);
    if (!priority) {
      return res.status(400).json({
        error: 'Invalid task priority. Expected low, medium, or high.',
      });
    }

    const rawProjectId = body.projectId ?? body.project_id;
    let resolvedProjectId;

    if (rawProjectId !== undefined && rawProjectId !== null && rawProjectId !== '') {
      const numericProjectId = Number(rawProjectId);
      if (!Number.isInteger(numericProjectId) || numericProjectId <= 0) {
        return res.status(400).json({
          error: 'Invalid project ID.',
        });
      }

      if (!userCanAccessProject(numericProjectId, userId)) {
        return res.status(403).json({
          error: 'You do not have access to the selected project.',
        });
      }
      resolvedProjectId = numericProjectId;
    } else {
      resolvedProjectId = resolveOrCreateDefaultProject(userId);
    }

    const insertResult = db
      .prepare(
        `
        INSERT INTO tasks (
          project_id,
          title,
          description,
          assigned_to,
          status,
          priority,
          due_date,
          created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(resolvedProjectId, title, description, userId, status, priority, dueDate, userId);

    const createdTask = fetchTaskById(Number(insertResult.lastInsertRowid));

    return res.status(201).json({
      task: formatTaskRow(createdTask),
    });
  } catch (error) {
    console.error('[TaskRoutes] Failed to create task:', error.message);
    return res.status(500).json({
      error: 'Unable to create task.',
    });
  }
});

/**
 * PATCH /api/tasks/:id
 * Updates an existing task (status, priority, title, description, due_date, project_id).
 */
router.patch('/:id', (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = Number(req.params.id);

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        error: 'Invalid task ID.',
      });
    }

    const existing = fetchTaskById(taskId);
    if (!existing) {
      return res.status(404).json({
        error: 'Task not found.',
      });
    }

    const hasAccess =
      existing.created_by === userId ||
      existing.assigned_to === userId ||
      userCanAccessProject(existing.project_id, userId);

    if (!hasAccess) {
      return res.status(403).json({
        error: 'You do not have permission to update this task.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const updates = [];
    const params = [];

    if (body.title !== undefined) {
      const nextTitle = typeof body.title === 'string' ? body.title.trim() : '';
      if (!nextTitle) {
        return res.status(400).json({ error: 'Task title cannot be empty.' });
      }
      updates.push('title = ?');
      params.push(nextTitle);
    }

    if (body.description !== undefined) {
      updates.push('description = ?');
      params.push(typeof body.description === 'string' ? body.description.trim() : '');
    }

    if (body.status !== undefined) {
      const nextStatus = normalizeStatus(body.status);
      if (!nextStatus) {
        return res.status(400).json({ error: 'Invalid task status.' });
      }
      updates.push('status = ?');
      params.push(nextStatus);
    }

    if (body.priority !== undefined) {
      const nextPriority = normalizePriority(body.priority);
      if (!nextPriority) {
        return res.status(400).json({ error: 'Invalid task priority.' });
      }
      updates.push('priority = ?');
      params.push(nextPriority);
    }

    if (body.dueDate !== undefined || body.due_date !== undefined) {
      const rawDate = body.dueDate ?? body.due_date;
      const nextDate = typeof rawDate === 'string' && rawDate.trim() ? rawDate.trim() : null;
      updates.push('due_date = ?');
      params.push(nextDate);
    }

    if (body.projectId !== undefined || body.project_id !== undefined) {
      const nextProjectId = Number(body.projectId ?? body.project_id);
      if (!Number.isInteger(nextProjectId) || nextProjectId <= 0 || !userCanAccessProject(nextProjectId, userId)) {
        return res.status(400).json({ error: 'Invalid or inaccessible project ID.' });
      }
      updates.push('project_id = ?');
      params.push(nextProjectId);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields provided to update.' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(taskId);

    db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const updatedTask = fetchTaskById(taskId);
    return res.status(200).json({
      task: formatTaskRow(updatedTask),
    });
  } catch (error) {
    console.error('[TaskRoutes] Failed to update task:', error.message);
    return res.status(500).json({
      error: 'Unable to update task.',
    });
  }
});

/**
 * DELETE /api/tasks/:id
 * Deletes a task owned by or accessible to the authenticated user.
 */
router.delete('/:id', (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = Number(req.params.id);

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        error: 'Invalid task ID.',
      });
    }

    const existing = fetchTaskById(taskId);
    if (!existing) {
      return res.status(404).json({
        error: 'Task not found.',
      });
    }

    const hasAccess =
      existing.created_by === userId ||
      existing.assigned_to === userId ||
      userCanAccessProject(existing.project_id, userId);

    if (!hasAccess) {
      return res.status(403).json({
        error: 'You do not have permission to delete this task.',
      });
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);

    return res.status(200).json({
      success: true,
      id: taskId,
    });
  } catch (error) {
    console.error('[TaskRoutes] Failed to delete task:', error.message);
    return res.status(500).json({
      error: 'Unable to delete task.',
    });
  }
});

module.exports = router;
