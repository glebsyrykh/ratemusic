import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { useI18n } from '../utils/i18n';

export default function Nav() {
  const { user, logout, isModOrAdmin, isAdmin } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { t, lang, toggleLang } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

  const links = (
    <>
      <Link to="/" className={isActive('/')}>{t('nav_discover')}</Link>
      <Link to="/charts" className={isActive('/charts')}>{t('nav_charts')}</Link>
      <Link to="/artists" className={isActive('/artists')}>{t('nav_artists')}</Link>
      <Link to="/labels" className={isActive('/labels')}>{t('nav_labels')}</Link>
      {user && <Link to="/submit" className={isActive('/submit')}>{t('nav_submit')}</Link>}
      {isModOrAdmin && <Link to="/moderation" className={isActive('/moderation')}>{t('nav_mod_queue')}</Link>}
      {isAdmin && <Link to="/admin" className={isActive('/admin')}>{t('nav_admin')}</Link>}
      {!user ? (
        <>
          <Link to="/login" className={isActive('/login')}>{t('nav_login')}</Link>
          <Link to="/register" className="btn btn-primary btn-sm">{t('nav_signup')}</Link>
        </>
      ) : (
        <div className="nav-user">
          {user.role !== 'user' && <span className={`role-badge ${user.role}`}>{user.role}</span>}
          <Link to={`/user/${user.username}`} className="nav-link">{user.username}</Link>
          <button className="nav-link" onClick={() => { logout(); navigate('/'); }}>{t('nav_logout')}</button>
        </div>
      )}
      <button className="nav-link lang-toggle" onClick={toggleLang} title={lang === 'en' ? 'Русский' : 'English'}>
        {lang === 'en' ? 'RU' : 'EN'}
      </button>
      <button className="nav-link theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Light' : 'Dark'}>
        {theme === 'dark' ? '☀' : '☾'}
      </button>
    </>
  );

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <Link to="/" className="nav-logo"><span className="dot"></span>{t('site_name')}</Link>
          <div className="nav-links nav-desktop">{links}</div>
          <div className="nav-mobile-controls">
            <button className="nav-link lang-toggle" onClick={toggleLang}>{lang === 'en' ? 'RU' : 'EN'}</button>
            <button className="nav-link theme-toggle" onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
            <button className="hamburger" onClick={() => setOpen(!open)} aria-label="Menu">
              <span className={`hamburger-line ${open ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${open ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${open ? 'open' : ''}`}></span>
            </button>
          </div>
        </div>
      </nav>
      <div className={`mobile-drawer ${open ? 'open' : ''}`}>
        <div className="mobile-drawer-content">{links}</div>
      </div>
      {open && <div className="mobile-overlay" onClick={() => setOpen(false)} />}
    </>
  );
}
