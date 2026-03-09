const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const api = {
  incidents: {
    list: (params) => request('/incidents?' + new URLSearchParams(params).toString()),
    dashboard: () => request('/incidents/dashboard'),
    metrics: () => request('/incidents/metrics'),
    get: (id) => request(`/incidents/${id}`),
    create: (body) => request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
  },
  teams: {
    list: () => request('/teams'),
    create: (body) => request('/teams', { method: 'POST', body: JSON.stringify(body) }),
  },
  escalationRules: {
    list: () => request('/escalation-rules'),
    update: (severity, body) => request(`/escalation-rules/${severity}`, { method: 'PUT', body: JSON.stringify(body) }),
  },
  timeline: {
    list: (incidentId) => request(`/timeline/incident/${incidentId}`),
    add: (incidentId, body) => request(`/timeline/incident/${incidentId}`, { method: 'POST', body: JSON.stringify(body) }),
  },
  rca: {
    get: (incidentId) => request(`/rca/incident/${incidentId}`),
    save: (incidentId, body) => request(`/rca/incident/${incidentId}`, { method: 'PUT', body: JSON.stringify(body) }),
  },
};
