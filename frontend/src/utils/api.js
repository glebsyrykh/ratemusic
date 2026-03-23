const API_BASE = process.env.REACT_APP_API_URL || '/api/v1';

function getToken() { return localStorage.getItem('rm_token'); }
export function setToken(token) { localStorage.setItem('rm_token', token); }
export function clearToken() { localStorage.removeItem('rm_token'); localStorage.removeItem('rm_user'); }
export function getStoredUser() { const u = localStorage.getItem('rm_user'); return u ? JSON.parse(u) : null; }
export function setStoredUser(user) { localStorage.setItem('rm_user', JSON.stringify(user)); }

async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),

  listAlbums: (params) => { const q = new URLSearchParams(params).toString(); return request(`/albums?${q}`); },
  getAlbum: (id) => request(`/albums/${id}`),
  submitAlbum: (body) => request('/albums', { method: 'POST', body: JSON.stringify(body) }),

  rateAlbum: (id, body) => request(`/albums/${id}/rate`, { method: 'POST', body: JSON.stringify(body) }),
  getAlbumRatings: (id, page) => request(`/albums/${id}/ratings?page=${page || 1}`),
  getMyRating: (id) => request(`/albums/${id}/my-rating`),
  deleteRating: (id) => request(`/albums/${id}/rate`, { method: 'DELETE' }),

  listGenres: () => request('/genres'),
  getGenre: (slug) => request(`/genres/${slug}`),

  listArtists: (params) => { const q = new URLSearchParams(params || {}).toString(); return request(`/artists?${q}`); },
  getArtist: (id) => request(`/artists/${id}`),
  submitArtist: (body) => request('/artists/submit', { method: 'POST', body: JSON.stringify(body) }),
  getBandMembers: (id) => request(`/artists/${id}/members`),
  addBandMember: (id, body) => request(`/artists/${id}/members`, { method: 'POST', body: JSON.stringify(body) }),

  listLabels: () => request('/labels'),
  getLabel: (slug) => request(`/labels/${slug}`),
  searchLabels: (q) => request(`/labels/search?q=${encodeURIComponent(q)}`),
  submitLabel: (body) => request('/labels/submit', { method: 'POST', body: JSON.stringify(body) }),

  getUserProfile: (username) => request(`/users/${username}`),
  getUserArtistMap: (username) => request(`/users/${username}/artist-map`),

  getChartLanguages: () => request('/charts/languages'),
  getChartYears: () => request('/charts/years'),
  getChartGenres: () => request('/charts/genres'),

  submitEdit: (body) => request('/edits/submit', { method: 'POST', body: JSON.stringify(body) }),
  submitGenre: (body) => request('/genres/submit', { method: 'POST', body: JSON.stringify(body) }),

  listPending: () => request('/moderation/pending'),
  moderateAlbum: (id, body) => request(`/moderation/albums/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listPendingArtists: () => request('/moderation/pending-artists'),
  moderateArtist: (id, body) => request(`/moderation/artists/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listPendingLabels: () => request('/moderation/pending-labels'),
  moderateLabel: (id, body) => request(`/moderation/labels/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listPendingEdits: () => request('/moderation/pending-edits'),
  moderateEdit: (id, body) => request(`/moderation/edits/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  listPendingGenres: () => request('/moderation/pending-genres'),
  moderateGenre: (id, body) => request(`/moderation/genres/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  listPendingGenres: () => request('/moderation/pending-genres'),
  moderateGenre: (id, body) => request(`/moderation/genres/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  adminListUsers: (params) => { const q = new URLSearchParams(params || {}).toString(); return request(`/admin/users?${q}`); },
  setUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
};
