const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ASSIGNABLE_ROLES = new Set(['admin', 'member']);
const ACCENT_COLORS = ['#2563eb', '#4f46e5', '#0d9488', '#d97706', '#16a34a'];

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function formatProjectRow(row, currentUserRole = null) {
  const totalTasks = Number(row.total_tasks) || 0;
  const completedTasks = Number(row.completed_tasks) || 0;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  let status = 'On Track';
  if (totalTasks > 0 && completedTasks === totalTasks) {
    status = 'Completed';
  } else if (row.in_progress_tasks > 0) {
    status = 'In Review';
  }

  const memberNames = row.member_names
    ? String(row.member_names).split(',').map((n) => n.trim()).filter(Boolean)
    : [];
  const teamInitials = Array.from(new Set(memberNames.map(getInitials)));
  if (teamInitials.length === 0 && row.owner_name) {
    teamInitials.push(getInitials(row.owner_name));
  }

  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    ownerId: row.owner_id,
    currentUserRole: currentUserRole || row.current_user_role || 'member',
    category: 'Workspace Project',
    status,
    progress,
    taskCount: totalTasks,
    completedCount: completedTasks,
    dueDate: row.latest_due_date || (row.created_at ? String(row.created_at).slice(0, 10) : ''),
    accentColor: ACCENT_COLORS[(Number(row.id) || 0) % ACCENT_COLORS.length],
    team: teamInitials,
    createdAt: row.created_at,
  };
}

function formatProjectTaskRow(row) {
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

function formatMemberRow(row) {
  return {
    id: row.user_id,
    membershipId: row.membership_id || null,
    name: row.name,
    email: row.email,
    initials: getInitials(row.name),
    role: row.role,
  };
}

function getProjectAccess(projectId, userId) {
  const project = db
    .prepare('SELECT id, name, description, owner_id, created_at FROM projects WHERE id = ?')
    .get(projectId);

  if (!project) {
    return { exists: false, authorized: false, role: null, project: null };
  }

  if (project.owner_id === userId) {
    return { exists: true, authorized: true, role: 'owner', project };
  }

  const membership = db
    .prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);

  if (!membership) {
    return { exists: true, authorized: false, role: null, project };
  }

  return { exists: true, authorized: true, role: membership.role, project };
}

function fetchProjectSummaryRow(projectId, userId) {
  return db
    .prepare(
      `
      SELECT
        p.id,
        p.name,
        p.description,
        p.owner_id,
        p.created_at,
        owner.name AS owner_name,
        CASE
          WHEN p.owner_id = ? THEN 'owner'
          ELSE COALESCE((SELECT pm.role FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?), 'member')
        END AS current_user_role,
        COUNT(DISTINCT t.id) AS total_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) AS completed_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'in_progress' THEN t.id END) AS in_progress_tasks,
        MAX(t.due_date) AS latest_due_date,
        GROUP_CONCAT(DISTINCT m_user.name) AS member_names
      FROM projects p
      INNER JOIN users owner ON owner.id = p.owner_id
      LEFT JOIN project_members pm_all ON pm_all.project_id = p.id
      LEFT JOIN users m_user ON m_user.id = pm_all.user_id
      LEFT JOIN tasks t ON t.project_id = p.id
      WHERE p.id = ?
      GROUP BY p.id
    `
    )
    .get(userId, userId, projectId);
}

function fetchProjectMembers(projectId, ownerId) {
  const rows = db
    .prepare(
      `
      SELECT
        pm.id AS membership_id,
        u.id AS user_id,
        u.name,
        u.email,
        pm.role
      FROM project_members pm
      INNER JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = ?
      ORDER BY
        CASE pm.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,
        u.name ASC
    `
    )
    .all(projectId);

  const hasOwner = rows.some((r) => r.user_id === ownerId);
  if (!hasOwner) {
    const ownerRow = db
      .prepare('SELECT id AS user_id, name, email FROM users WHERE id = ?')
      .get(ownerId);
    if (ownerRow) {
      rows.unshift({
        membership_id: null,
        user_id: ownerRow.user_id,
        name: ownerRow.name,
        email: ownerRow.email,
        role: 'owner',
      });
    }
  }

  return rows.map(formatMemberRow);
}

/**
 * GET /api/projects
 * Lists all projects owned by or shared with the authenticated user.
 */
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;

    const rows = db
      .prepare(
        `
        SELECT
          p.id,
          p.name,
          p.description,
          p.owner_id,
          p.created_at,
          owner.name AS owner_name,
          CASE
            WHEN p.owner_id = ? THEN 'owner'
            ELSE COALESCE((SELECT pm_self.role FROM project_members pm_self WHERE pm_self.project_id = p.id AND pm_self.user_id = ?), 'member')
          END AS current_user_role,
          COUNT(DISTINCT t.id) AS total_tasks,
          COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) AS completed_tasks,
          COUNT(DISTINCT CASE WHEN t.status = 'in_progress' THEN t.id END) AS in_progress_tasks,
          MAX(t.due_date) AS latest_due_date,
          GROUP_CONCAT(DISTINCT m_user.name) AS member_names
        FROM projects p
        INNER JOIN users owner ON owner.id = p.owner_id
        LEFT JOIN project_members pm_all ON pm_all.project_id = p.id
        LEFT JOIN users m_user ON m_user.id = pm_all.user_id
        LEFT JOIN tasks t ON t.project_id = p.id
        WHERE p.owner_id = ?
          OR EXISTS (
            SELECT 1 FROM project_members pm
            WHERE pm.project_id = p.id AND pm.user_id = ?
          )
        GROUP BY p.id
        ORDER BY p.created_at DESC, p.id DESC
      `
      )
      .all(userId, userId, userId, userId);

    return res.status(200).json({
      projects: rows.map((row) => formatProjectRow(row)),
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to fetch projects:', error.message);
    return res.status(500).json({
      error: 'Unable to load projects.',
    });
  }
});

/**
 * POST /api/projects
 * Creates a new project owned by the authenticated user.
 */
router.post('/', (req, res) => {
  try {
    const userId = req.user.id;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (!name) {
      return res.status(400).json({
        error: 'Project name is required.',
      });
    }

    const createProjectTx = db.transaction(() => {
      const insertProject = db
        .prepare('INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)')
        .run(name, description, userId);

      const projectId = Number(insertProject.lastInsertRowid);

      db.prepare(
        'INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)'
      ).run(projectId, userId, 'owner');

      return fetchProjectSummaryRow(projectId, userId);
    });

    const createdRow = createProjectTx();

    return res.status(201).json({
      project: formatProjectRow(createdRow, 'owner'),
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to create project:', error.message);
    return res.status(500).json({
      error: 'Unable to create project.',
    });
  }
});

/**
 * GET /api/projects/:id
 * Returns project details, tasks, computed progress, and project members for authorized users.
 */
router.get('/:id', (req, res) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const access = getProjectAccess(projectId, req.user.id);
    if (!access.exists) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    if (!access.authorized) {
      return res.status(403).json({ error: 'You do not have access to this project.' });
    }

    const summaryRow = fetchProjectSummaryRow(projectId, req.user.id);
    const project = formatProjectRow(summaryRow, access.role);

    const taskRows = db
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
        WHERE t.project_id = ?
        ORDER BY t.created_at DESC, t.id DESC
      `
      )
      .all(projectId);

    const members = fetchProjectMembers(projectId, access.project.owner_id);

    return res.status(200).json({
      project,
      progress: project.progress,
      tasks: taskRows.map(formatProjectTaskRow),
      members,
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to fetch project details:', error.message);
    return res.status(500).json({ error: 'Unable to load project details.' });
  }
});

/**
 * PATCH /api/projects/:id
 * Allows authorized project owners or admins to update project name and description.
 */
router.patch('/:id', (req, res) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const access = getProjectAccess(projectId, req.user.id);
    if (!access.exists) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    if (!access.authorized || (access.role !== 'owner' && access.role !== 'admin')) {
      return res.status(403).json({
        error: 'Only project owners or admins can update this project.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const updates = [];
    const params = [];

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        return res.status(400).json({ error: 'Project name cannot be empty.' });
      }
      updates.push('name = ?');
      params.push(body.name.trim());
    }

    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        return res.status(400).json({ error: 'Project description must be text.' });
      }
      updates.push('description = ?');
      params.push(body.description.trim());
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'Provide project name or description to update.',
      });
    }

    params.push(projectId);
    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const updatedRow = fetchProjectSummaryRow(projectId, req.user.id);
    return res.status(200).json({
      project: formatProjectRow(updatedRow, access.role),
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to update project:', error.message);
    return res.status(500).json({ error: 'Unable to update project.' });
  }
});

/**
 * DELETE /api/projects/:id
 * Allows only the project owner to delete the project (cascading members and tasks).
 */
router.delete('/:id', (req, res) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const access = getProjectAccess(projectId, req.user.id);
    if (!access.exists) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    if (!access.authorized || access.role !== 'owner') {
      return res.status(403).json({
        error: 'Only the project owner can delete this project.',
      });
    }

    db.prepare('DELETE FROM projects WHERE id = ?').run(projectId);

    return res.status(200).json({
      success: true,
      id: projectId,
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to delete project:', error.message);
    return res.status(500).json({ error: 'Unable to delete project.' });
  }
});

/**
 * POST /api/projects/:id/members
 * Adds an existing user (by email) to the project. Owner/admin only.
 */
router.post('/:id/members', (req, res) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const access = getProjectAccess(projectId, req.user.id);
    if (!access.exists) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    if (!access.authorized || (access.role !== 'owner' && access.role !== 'admin')) {
      return res.status(403).json({
        error: 'Only project owners or admins can manage project members.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'member';

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid member email address.' });
    }

    if (!ASSIGNABLE_ROLES.has(role)) {
      return res.status(400).json({ error: 'Role must be either admin or member.' });
    }

    const targetUser = db
      .prepare('SELECT id, name, email FROM users WHERE email = ?')
      .get(email);

    if (!targetUser) {
      return res.status(404).json({
        error: 'No registered user found with that email address.',
      });
    }

    const existingMembership = db
      .prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
      .get(projectId, targetUser.id);

    if (existingMembership || targetUser.id === access.project.owner_id) {
      return res.status(409).json({
        error: 'This user is already a member of the project.',
      });
    }

    const insertResult = db
      .prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)')
      .run(projectId, targetUser.id, role);

    const member = formatMemberRow({
      membership_id: Number(insertResult.lastInsertRowid),
      user_id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      role,
    });

    return res.status(201).json({ member });
  } catch (error) {
    if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'This user is already a member of the project.',
      });
    }
    console.error('[ProjectRoutes] Failed to add project member:', error.message);
    return res.status(500).json({ error: 'Unable to add project member.' });
  }
});

/**
 * DELETE /api/projects/:id/members/:userId
 * Removes a member from a project. Owner/admin only; project owner cannot be removed.
 */
router.delete('/:id/members/:userId', (req, res) => {
  try {
    const projectId = parsePositiveInt(req.params.id);
    const targetUserId = parsePositiveInt(req.params.userId);

    if (!projectId || !targetUserId) {
      return res.status(400).json({ error: 'Invalid project or user ID.' });
    }

    const access = getProjectAccess(projectId, req.user.id);
    if (!access.exists) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    if (!access.authorized || (access.role !== 'owner' && access.role !== 'admin')) {
      return res.status(403).json({
        error: 'Only project owners or admins can manage project members.',
      });
    }

    if (targetUserId === access.project.owner_id) {
      return res.status(400).json({
        error: 'The project owner cannot be removed from the project.',
      });
    }

    const existingMembership = db
      .prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
      .get(projectId, targetUserId);

    if (!existingMembership) {
      return res.status(404).json({ error: 'Member not found in this project.' });
    }

    const removeMemberTx = db.transaction(() => {
      db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(
        projectId,
        targetUserId
      );
      db.prepare(
        'UPDATE tasks SET assigned_to = NULL, updated_at = CURRENT_TIMESTAMP WHERE project_id = ? AND assigned_to = ?'
      ).run(projectId, targetUserId);
    });

    removeMemberTx();

    return res.status(200).json({
      success: true,
      userId: targetUserId,
    });
  } catch (error) {
    console.error('[ProjectRoutes] Failed to remove project member:', error.message);
    return res.status(500).json({ error: 'Unable to remove project member.' });
  }
});

module.exports = router;
