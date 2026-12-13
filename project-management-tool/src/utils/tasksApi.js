const API_ORIGIN = 'http://localhost:5001/api';

const DB_TO_UI_STATUS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  completed: 'Completed',
};

const UI_TO_DB_STATUS = {
  'To Do': 'todo',
  'In Progress': 'in_progress',
  Completed: 'completed',
};

const DB_TO_UI_PRIORITY = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const UI_TO_DB_PRIORITY = {
  Low: 'low',
  Medium: 'medium',
  High: 'high',
};

export function mapTaskFromApi(apiTask) {
  return {
    id: apiTask.id,
    projectId: apiTask.projectId,
    project: apiTask.projectName || 'My Workspace',
    title: apiTask.title,
    description: apiTask.description || '',
    priority: DB_TO_UI_PRIORITY[apiTask.priority] || 'Medium',
    dueDate: apiTask.dueDate || '',
    status: DB_TO_UI_STATUS[apiTask.status] || 'To Do',
    assignee: apiTask.assigneeInitials || 'U',
    createdAt: apiTask.createdAt,
  };
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function apiRequest(path, token, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    Authorization: `Bearer ${token}`,
    ...options.headers,
  };

  const response = await fetch(`${API_ORIGIN}${path}`, {
    ...options,
    headers,
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function fetchProjects(token) {
  const data = await apiRequest('/projects', token, { method: 'GET' });
  return Array.isArray(data.projects) ? data.projects : [];
}

export async function createProject(token, { name, description }) {
  const data = await apiRequest('/projects', token, {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
  return data.project;
}

export async function fetchProjectDetails(token, projectId) {
  const data = await apiRequest(`/projects/${projectId}`, token, {
    method: 'GET',
  });
  return {
    project: data.project,
    progress: data.progress ?? data.project?.progress ?? 0,
    tasks: Array.isArray(data.tasks) ? data.tasks.map(mapTaskFromApi) : [],
    members: Array.isArray(data.members) ? data.members : [],
  };
}

export async function updateProject(token, projectId, { name, description }) {
  const data = await apiRequest(`/projects/${projectId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ name, description }),
  });
  return data.project;
}

export async function deleteProject(token, projectId) {
  return apiRequest(`/projects/${projectId}`, token, {
    method: 'DELETE',
  });
}

export async function addProjectMember(token, projectId, { email, role = 'member' }) {
  const data = await apiRequest(`/projects/${projectId}/members`, token, {
    method: 'POST',
    body: JSON.stringify({ email, role }),
  });
  return data.member;
}

export async function removeProjectMember(token, projectId, userId) {
  return apiRequest(`/projects/${projectId}/members/${userId}`, token, {
    method: 'DELETE',
  });
}

export async function fetchTasks(token) {
  const data = await apiRequest('/tasks', token, { method: 'GET' });
  return Array.isArray(data.tasks) ? data.tasks.map(mapTaskFromApi) : [];
}

export async function createTask(token, { title, description, priority, dueDate, status, projectId }) {
  const data = await apiRequest('/tasks', token, {
    method: 'POST',
    body: JSON.stringify({
      title,
      description,
      priority: UI_TO_DB_PRIORITY[priority] || 'medium',
      dueDate: dueDate || null,
      status: UI_TO_DB_STATUS[status] || 'todo',
      ...(projectId ? { projectId } : {}),
    }),
  });
  return mapTaskFromApi(data.task);
}

export async function updateTaskStatus(token, taskId, statusLabel) {
  const data = await apiRequest(`/tasks/${taskId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      status: UI_TO_DB_STATUS[statusLabel] || 'todo',
    }),
  });
  return mapTaskFromApi(data.task);
}

export async function deleteTask(token, taskId) {
  return apiRequest(`/tasks/${taskId}`, token, {
    method: 'DELETE',
  });
}
