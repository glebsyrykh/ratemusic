import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import { ToastProvider } from './components/Toast';
import { I18nProvider } from './utils/i18n';
import Nav from './components/Nav';
import HomePage from './pages/HomePage';
import ChartsPage from './pages/ChartsPage';
import AlbumDetailPage from './pages/AlbumDetailPage';
import SubmitPage from './pages/SubmitPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ModerationPage from './pages/ModerationPage';
import UserProfilePage from './pages/UserProfilePage';
import ArtistPage from './pages/ArtistPage';
import ArtistsListPage from './pages/ArtistsListPage';
import GenrePage from './pages/GenrePage';
import LabelPage from './pages/LabelPage';
import LabelsListPage from './pages/LabelsListPage';
import AdminPage from './pages/AdminPage';
import './styles/App.css';

export default function App() {
  return (
    <BrowserRouter>
      <I18nProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <Nav />
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/charts" element={<ChartsPage />} />
                <Route path="/album/:id" element={<AlbumDetailPage />} />
                <Route path="/submit" element={<SubmitPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/moderation" element={<ModerationPage />} />
                <Route path="/user/:username" element={<UserProfilePage />} />
                <Route path="/artist/:id" element={<ArtistPage />} />
                <Route path="/artists" element={<ArtistsListPage />} />
                <Route path="/genre/:slug" element={<GenrePage />} />
                <Route path="/label/:slug" element={<LabelPage />} />
                <Route path="/labels" element={<LabelsListPage />} />
                <Route path="/admin" element={<AdminPage />} />
              </Routes>
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </I18nProvider>
    </BrowserRouter>
  );
}
