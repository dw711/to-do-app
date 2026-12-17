// Real data service: talks to the Flask API. Every method returns a promise
// resolving to the same shapes the backend's to_dict() methods produce.
import { apiJson } from '../api';

const json = body => JSON.stringify(body);

export const apiTasksService = {
  // filters: { q, tagId, dueFrom, dueBefore } — all optional.
  listTasks(filters = {}, { signal } = {}) {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.tagId) params.set('tag_id', String(filters.tagId));
    if (filters.dueFrom) params.set('due_from', filters.dueFrom);
    if (filters.dueBefore) params.set('due_before', filters.dueBefore);
    const qs = params.toString();
    return apiJson(qs ? `/api/tasks?${qs}` : '/api/tasks', { signal });
  },
  createTask: data => apiJson('/api/tasks', { method: 'POST', body: json(data) }),
  updateTask: (id, data) => apiJson(`/api/tasks/${id}`, { method: 'PATCH', body: json(data) }),
  moveTask: (id, status, position) =>
    apiJson(`/api/tasks/${id}/move`, { method: 'PATCH', body: json({ status, position }) }),
  setTaskTags: (id, tagIds) =>
    apiJson(`/api/tasks/${id}/tags`, { method: 'PUT', body: json({ tag_ids: tagIds }) }),
  deleteTask: id => apiJson(`/api/tasks/${id}`, { method: 'DELETE' }),
  listTags: () => apiJson('/api/tags'),
  createTag: data => apiJson('/api/tags', { method: 'POST', body: json(data) }),
  deleteTag: id => apiJson(`/api/tags/${id}`, { method: 'DELETE' }),
};
