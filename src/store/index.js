import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import candidatesReducer from '../features/candidates/candidatesSlice';
import sessionReducer from '../features/session/sessionSlice';
import authReducer from '../features/auth/authSlice';

const rootReducer = combineReducers({
  candidates: candidatesReducer,
  session: sessionReducer,
  auth: authReducer
});

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['candidates', 'session', 'auth']
};

const persisted = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persisted
});

export const persistor = persistStore(store);
