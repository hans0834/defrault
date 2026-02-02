const API_BASE = '/api';

async function fetchJSON(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  if (response.status === 204) return null;
  return response.json();
}

// Projects
export const getProjects = (includeArchived = false) =>
  fetchJSON(`/projects?includeArchived=${includeArchived}`);

export const createProject = (data) =>
  fetchJSON('/projects', { method: 'POST', body: JSON.stringify(data) });

export const updateProject = (id, data) =>
  fetchJSON(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteProject = (id) =>
  fetchJSON(`/projects/${id}`, { method: 'DELETE' });

// Tasks
export const getTasks = (options = {}) => {
  const params = new URLSearchParams();
  if (options.project_id) params.set('project_id', options.project_id);
  if (options.includeArchived) params.set('includeArchived', 'true');
  if (options.includeCompleted) params.set('includeCompleted', 'true');
  return fetchJSON(`/tasks?${params}`);
};

export const createTask = (data) =>
  fetchJSON('/tasks', { method: 'POST', body: JSON.stringify(data) });

export const updateTask = (id, data) =>
  fetchJSON(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteTask = (id) =>
  fetchJSON(`/tasks/${id}`, { method: 'DELETE' });

// Time Entries
export const getTimeEntries = (options = {}) => {
  const params = new URLSearchParams();
  if (options.project_id) params.set('project_id', options.project_id);
  if (options.task_id) params.set('task_id', options.task_id);
  if (options.start_date) params.set('start_date', options.start_date);
  if (options.end_date) params.set('end_date', options.end_date);
  if (options.limit) params.set('limit', options.limit);
  return fetchJSON(`/time-entries?${params}`);
};

export const getCurrentEntry = () =>
  fetchJSON('/time-entries/current');

export const startTimer = (data) =>
  fetchJSON('/time-entries/start', { method: 'POST', body: JSON.stringify(data) });

export const stopTimer = () =>
  fetchJSON('/time-entries/stop', { method: 'POST' });

export const createTimeEntry = (data) =>
  fetchJSON('/time-entries', { method: 'POST', body: JSON.stringify(data) });

export const updateTimeEntry = (id, data) =>
  fetchJSON(`/time-entries/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteTimeEntry = (id) =>
  fetchJSON(`/time-entries/${id}`, { method: 'DELETE' });

// Tags
export const getTags = () => fetchJSON('/tags');

export const createTag = (data) =>
  fetchJSON('/tags', { method: 'POST', body: JSON.stringify(data) });

export const updateTag = (id, data) =>
  fetchJSON(`/tags/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteTag = (id) =>
  fetchJSON(`/tags/${id}`, { method: 'DELETE' });

// Reports
export const getDailyReport = (date) =>
  fetchJSON(`/reports/daily?date=${date}`);

export const getWeeklyReport = (startDate) =>
  fetchJSON(`/reports/weekly${startDate ? `?start_date=${startDate}` : ''}`);

export const getProjectReport = (projectId) =>
  fetchJSON(`/reports/project/${projectId}`);

// Daily Goals
export const getDailyGoal = (date) =>
  fetchJSON(`/daily-goals/${date}`);

export const updateDailyGoal = (date, data) =>
  fetchJSON(`/daily-goals/${date}`, { method: 'PUT', body: JSON.stringify(data) });
