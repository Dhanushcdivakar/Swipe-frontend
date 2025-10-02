import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import api from '../services/api';
import { setAuth } from '../features/auth/authSlice';
import VantaBackground from '../components/VantaBackground';

export default function Signup() {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await api.post('/api/auth/signup', form);
      dispatch(setAuth(res.data.data));
      window.location.href = '/login';
    } catch (e) {
      setErr(e?.response?.data?.message || 'Signup failed');
    }
  };

  return (
    <VantaBackground>
      <div className="card shadow">
        <div className="card-body">
          <h4 className="mb-3 text-center">Create Account</h4>
          {err && <div className="alert alert-danger">{err}</div>}
          <form onSubmit={onSubmit}>
            <div className="mb-3">
              <label className="form-label">Name (optional)</label>
              <input className="form-control" value={form.name}
                     onChange={e=>setForm({...form, name: e.target.value})} />
            </div>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input className="form-control" type="email" value={form.email}
                     onChange={e=>setForm({...form, email: e.target.value})} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <input className="form-control" type="password" value={form.password}
                     onChange={e=>setForm({...form, password: e.target.value})} required />
            </div>
            <button className="btn btn-primary w-100" type="submit">Sign Up</button>
          </form>
          <div className="text-center mt-3">
            <a href="/login">Already have an account? Sign in</a>
          </div>
        </div>
      </div>
    </VantaBackground>
  );
}
