export function formatEventDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toISOString().slice(0, 10);
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatCountdown(targetDateStr) {
  if (!targetDateStr) return '—';
  const diff = new Date(targetDateStr).getTime() - Date.now();
  if (diff <= 0) return 'Closed';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return `${days}d ${hours}h ${mins}m`;
}

export function getEventMonogram(title = '', category = '') {
  const src = (category || title || 'EV').trim();
  const clean = src.replace(/[^a-zA-Z0-9\s]/g, '');
  if (clean.length >= 2) {
    return clean.slice(0, 2).toUpperCase();
  }
  return 'EV';
}

export function getUserInitials(name = '', username = '') {
  const parts = (name || username || 'U').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}
