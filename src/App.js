import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Interviewee from './pages/Interviewee';
import Interviewer from './pages/Interviewer';
import WelcomeBackModal from './components/WelcomeBackModal';
import { useDispatch, useSelector } from 'react-redux';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import api from './services/api';
import { setUser, clearAuth } from './features/auth/authSlice';
import { setWelcome, setResumePaused, resetWelcomeStatusOnLoad, setFrozenRemaining } from './features/session/sessionSlice';
import UserMenu from './components/UserMenu';

export default function App() {
  const showWelcome = useSelector(s => s.session.showWelcome);
  const token = useSelector(s => s.auth.token);
  const user = useSelector(s => s.auth.user);
  const step = useSelector(s => s.session.interview.step);
  const deadline = useSelector(s => s.session.interview.timers?.deadline);
  const welcomeShownForSession = useSelector(s => s.session.welcomeShownForSession);
  const resumePaused = useSelector(s => s.session.resumePaused);

  const dispatch = useDispatch();
  const isAuthed = !!token && !!user;

  // Reset the welcome modal flag on every page load.
  useEffect(() => {
    dispatch(resetWelcomeStatusOnLoad());
  }, [dispatch]);

  // Freeze remaining time on HIDE or UNLOAD — so tab close behaves like refresh.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && step === 'interview' && deadline && !resumePaused) {
        const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        dispatch(setFrozenRemaining(remaining));
        try { localStorage.setItem('aiia_frozen_remaining', String(remaining)); } catch {}
        dispatch(setResumePaused(true));
      }
    };

    const handleBeforeUnload = () => {
      if (step === 'interview' && deadline && !resumePaused) {
        const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        dispatch(setFrozenRemaining(remaining));
        try { localStorage.setItem('aiia_frozen_remaining', String(remaining)); } catch {}
        dispatch(setResumePaused(true));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [step, deadline, resumePaused, dispatch]);

  // hydrate user if token exists
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (token && !user) {
        try {
          const res = await api.get('/api/auth/me');
          if (!mounted) return;
          dispatch(setUser(res.data.data.user));
        } catch {
          dispatch(clearAuth());
          window.location.href = '/login';
        }
      }
    };
    load();
    return () => { mounted = false; };
  }, [token, user, dispatch]);

  // Welcome Back modal logic on load
  useEffect(() => {
    if (!isAuthed) return;
    if (welcomeShownForSession) return;
    if (step === 'interview' && deadline) {
      // Restore frozen remaining from localStorage (if present) before showing modal
      let frozen = null;
      try {
        const raw = localStorage.getItem('aiia_frozen_remaining');
        if (raw != null && raw !== '') frozen = Number(raw);
      } catch {}
      if (Number.isFinite(frozen)) {
        dispatch(setFrozenRemaining(frozen));
      }
      dispatch(setResumePaused(true));
      dispatch(setWelcome(true));
    }
  }, [isAuthed, step, deadline, welcomeShownForSession, dispatch]);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <nav className="navbar navbar-expand-lg navbar-app px-3">
          <span className="navbar-brand fw-bold">AI Interview Assistant</span>
          <button
            className="navbar-toggler" type="button"
            data-bs-toggle="collapse" data-bs-target="#nav"
            aria-controls="nav" aria-expanded="false" aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div id="nav" className="collapse navbar-collapse">
            <div className="navbar-nav">
              {isAuthed && (
                <>
                  <NavLink className="nav-link" to="/">Interviewee</NavLink>
                  <NavLink className="nav-link" to="/interviewer">Interviewer</NavLink>
                </>
              )}
              {!isAuthed && (
                <>
                  <NavLink className="nav-link" to="/login">Login</NavLink>
                  <NavLink className="nav-link" to="/signup">Signup</NavLink>
                </>
              )}
            </div>
            {isAuthed && <UserMenu />}
          </div>
        </nav>

        <main className="main-wrap">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<ProtectedRoute><Interviewee /></ProtectedRoute>} />
            <Route path="/interviewer" element={<ProtectedRoute><Interviewer /></ProtectedRoute>} />
          </Routes>
        </main>

        <footer className="text-center small py-3 app-footer">
          Built with Bootstrap 5 • Inspired by Ant Design
        </footer>
      </div>

      {showWelcome && <WelcomeBackModal />}
    </BrowserRouter>
  );
}
