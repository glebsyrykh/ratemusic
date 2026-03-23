import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await register(username, email, password); toast(t('account_created')); navigate('/'); }
    catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div className="auth-page"><div className="auth-card">
      <h1 className="auth-title">{t('join_title')}</h1>
      <p className="auth-subtitle">{t('join_subtitle')}</p>
      {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group"><label className="form-label">{t('username')}</label><input className="form-input" value={username} onChange={e => setUsername(e.target.value)} required minLength={3} maxLength={50} /><div className="form-hint">{t('username_hint')}</div></div>
        <div className="form-group"><label className="form-label">{t('email')}</label><input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="form-group"><label className="form-label">{t('password')}</label><input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} /><div className="form-hint">{t('password_hint')}</div></div>
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>{loading ? '...' : t('btn_create')}</button>
      </form>
      <p style={{ marginTop: 20, textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{t('have_account')} <Link to="/login">{t('nav_login')}</Link></p>
    </div></div>
  );
}
