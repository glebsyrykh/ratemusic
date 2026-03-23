import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { useToast } from '../components/Toast';
import { useI18n } from '../utils/i18n';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(email, password); toast(t('welcome_msg')); navigate('/'); }
    catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div className="auth-page"><div className="auth-card">
      <h1 className="auth-title">{t('welcome_back')}</h1>
      <p className="auth-subtitle">{t('login_subtitle')}</p>
      {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group"><label className="form-label">{t('email')}</label><input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="form-group"><label className="form-label">{t('password')}</label><input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>{loading ? '...' : t('btn_login')}</button>
      </form>
      <p style={{ marginTop: 20, textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-dim)' }}>{t('no_account')} <Link to="/register">{t('nav_signup')}</Link></p>
    </div></div>
  );
}
