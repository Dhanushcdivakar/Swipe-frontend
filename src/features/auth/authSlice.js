import { createSlice } from '@reduxjs/toolkit';

const tokenFromStorage = localStorage.getItem('token');

const initialState = {
  token: tokenFromStorage || null,
  user: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuth(state, action) {
      state.token = action.payload.token;
      state.user = action.payload.user || null;
      if (state.token) localStorage.setItem('token', state.token);
    },
    setUser(state, action) {
      state.user = action.payload || null;
    },
    clearAuth(state) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('token');
    }
  }
});

export const { setAuth, setUser, clearAuth } = authSlice.actions;
export default authSlice.reducer;
