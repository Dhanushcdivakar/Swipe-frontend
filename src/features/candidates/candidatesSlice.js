import { createSlice, nanoid } from '@reduxjs/toolkit';

const initialState = {
  list: [], // {id, name, email, phone, resumeMeta, chats:[], score, summary, createdAt}
  activeCandidateId: null
};

export const candidatesSlice = createSlice({
  name: 'candidates',
  initialState,
  reducers: {
    createCandidate: {
      reducer(state, action) {
        state.list.push(action.payload);
        state.activeCandidateId = action.payload.id;
      },
      prepare({ name, email, phone, resumeMeta }) {
        return { payload: { id: nanoid(), name, email, phone, resumeMeta, chats: [], score: null, summary: '', createdAt: Date.now() } };
      }
    },
    appendChat(state, action) {
      const c = state.list.find(x => x.id === state.activeCandidateId);
      if (c) c.chats.push(action.payload);
    },
    setScoreSummary(state, action) {
      const { score, summary } = action.payload;
      const c = state.list.find(x => x.id === state.activeCandidateId);
      if (c) { c.score = score; c.summary = summary; }
    },
    selectCandidate(state, action) {
      state.activeCandidateId = action.payload;
    },
    upsertCandidate(state, action) {
      const idx = state.list.findIndex(x => x.id === action.payload.id);
      if (idx >= 0) state.list[idx] = { ...state.list[idx], ...action.payload };
      else state.list.push(action.payload);
    },
    clearActiveCandidate(state) {
      state.activeCandidateId = null;
    }
  }
});

export const {
  createCandidate,
  appendChat,
  setScoreSummary,
  selectCandidate,
  upsertCandidate,
  clearActiveCandidate
} = candidatesSlice.actions;

export default candidatesSlice.reducer;