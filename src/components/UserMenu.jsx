import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearAuth } from '../features/auth/authSlice';
import { resetForNewInterview, clearBanner } from '../features/session/sessionSlice';
import { clearActiveCandidate } from '../features/candidates/candidatesSlice';

export default function UserMenu() {
  const dispatch = useDispatch();
  const name = useSelector(s => s.auth.user?.name) || '';
  const email = useSelector(s => s.auth.user?.email) || '';

  const logout = () => {
    // Clear Redux state
    dispatch(clearAuth());
    dispatch(clearBanner());
    dispatch(resetForNewInterview());
    dispatch(clearActiveCandidate());

    // ALSO clear redux-persist snapshot so old auth doesn't rehydrate
    try {
      localStorage.removeItem('persist:root');
    } catch (e) {
      console.warn('Failed to clear persisted store', e);
    }

    // redirect to login
    window.location.href = '/login';
  };

  return (
    <div className="ms-auto d-flex align-items-center gap-3">
      <span className="text-muted small">
        {name ? <>Hello, <b>{name}</b></> : <>{email}</>}
      </span>
      <button className="btn btn-outline-secondary btn-sm" onClick={logout}>
        Logout
      </button>
    </div>
  );
}