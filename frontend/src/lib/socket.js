import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(window.location.origin, { path: '/socket.io', transports: ['websocket', 'polling'] });
  }
  return socket;
}

export function subscribeIncident(incidentId, handlers = {}) {
  const s = getSocket();
  s.emit('subscribe_incident', incidentId);
  const off = () => {
    s.emit('unsubscribe_incident', incidentId);
    if (handlers.incident_updated) s.off('incident_updated', handlers.incident_updated);
    if (handlers.timeline_updated) s.off('timeline_updated', handlers.timeline_updated);
  };
  if (handlers.incident_updated) s.on('incident_updated', handlers.incident_updated);
  if (handlers.timeline_updated) s.on('timeline_updated', handlers.timeline_updated);
  return off;
}

export function onIncidentCreated(callback) {
  const s = getSocket();
  s.on('incident_created', callback);
  return () => s.off('incident_created', callback);
}

export function onIncidentUpdated(callback) {
  const s = getSocket();
  s.on('incident_updated', callback);
  return () => s.off('incident_updated', callback);
}
