import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';

export default function AdminPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { if (!isAdmin) navigate('/'); }, [isAdmin, navigate]);

  useEffect(() => {
    setLoading(true);
    const params = { page };
    if (search) params.q = search;
    api.adminListUsers(params).then(res => { setUsers(res.data || []); setTotalPages(res.total_pages || 1); }).catch(console.error).finally(() => setLoading(false));
  }, [page, search]);

  const changeRole = async (userId, role) => {
    try {
      await api.setUserRole(userId, role);
      toast(`Role updated to ${role}`);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u));
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div className="page"><div className="container" style={{ maxWidth: 900 }}>
      <div className="section-header">
        <h1 className="section-title">Admin Panel</h1>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-dim)' }}>User Management</span>
      </div>

      <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} style={{ display: 'flex', gap: 8, marginBottom: 24, maxWidth: 400 }}>
        <input className="form-input" placeholder="Search by username or email..." value={searchInput} onChange={e => setSearchInput(e.target.value)} style={{ flex: 1 }} />
        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
      </form>

      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '0', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', padding: '8px 16px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
            <span>User</span><span>Email</span><span>Role</span><span>Actions</span>
          </div>
          {users.map(u => (
            <div key={u.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: 12, alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.username}</span>
                {u.display_name && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 6 }}>({u.display_name})</span>}
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Joined {new Date(u.created_at).toLocaleDateString()}</div>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{u.email}</span>
              <span className={`role-badge ${u.role}`} style={{ fontSize: '0.7rem' }}>{u.role}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {u.role !== 'user' && <button className="btn btn-ghost btn-sm" onClick={() => changeRole(u.id, 'user')} style={{ fontSize: '0.7rem' }}>→ User</button>}
                {u.role !== 'moderator' && <button className="btn btn-ghost btn-sm" onClick={() => changeRole(u.id, 'moderator')} style={{ fontSize: '0.7rem', color: 'var(--warning)' }}>→ Mod</button>}
                {u.role !== 'admin' && <button className="btn btn-ghost btn-sm" onClick={() => changeRole(u.id, 'admin')} style={{ fontSize: '0.7rem', color: 'var(--danger)' }}>→ Admin</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
        <span style={{ padding: '6px 14px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{page} / {totalPages}</span>
        <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
      </div>}
    </div></div>
  );
}
