import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  showWelcome: false,
  interview: {
    step: 'collect',
    levelIndex: 0,
    timers: {
      deadline: null,
      pauseStartTime: null,     // when pause was initiated
      remainingAtPause: null    // exact seconds remaining when we paused
    },
    currentQuestion: null,
    progress: 0
  },
  candidateDraft: { name: '', email: '', phone: '' },
  banner: null,

  // Welcome-back control
  welcomeShownForSession: false,
  resumePaused: false,
  resumeSignal: 0
};

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    resetWelcomeStatusOnLoad(state) {
      state.welcomeShownForSession = false;
    },
    
    setWelcome(state, action) { state.showWelcome = action.payload; },
    setDraft(state, action) { state.candidateDraft = { ...state.candidateDraft, ...action.payload }; },
    setInterviewState(state, action) { state.interview = { ...state.interview, ...action.payload }; },
    resetSession() { return initialState; },

    setBanner(state, action) { state.banner = action.payload; },
    clearBanner(state) { state.banner = null; },

    resetForNewInterview(state) {
      state.interview = {
        step: 'collect',
        levelIndex: 0,
        timers: {
          deadline: null,
          pauseStartTime: null,
          remainingAtPause: null
        },
        currentQuestion: null,
        progress: 0
      };
      state.candidateDraft = { name: '', email: '', phone: '' };
      state.showWelcome = false;
      state.welcomeShownForSession = false;
      state.resumePaused = false;
      state.resumeSignal = 0;
    },

    markFreshStart(state) {
      state.showWelcome = false;
      state.welcomeShownForSession = false;
      state.resumePaused = false;
      state.resumeSignal = 0;
    },
    
    markWelcomeShown(state) {
      state.welcomeShownForSession = true;
    },

    // Pausing toggler; if pausing, record the time
    setResumePaused(state, action) {
      state.resumePaused = !!action.payload;
      if (state.resumePaused) {
        state.interview.timers.pauseStartTime = Date.now();
      }
    },
    
    bumpResumeSignal(state) {
      state.resumeSignal += 1;
    },

    // NEW: Store the exact remaining seconds at the moment of pause/close
    setFrozenRemaining(state, action) {
      const secs = action.payload; // number | null
      state.interview.timers.remainingAtPause =
        (typeof secs === 'number' && Number.isFinite(secs))
          ? Math.max(0, Math.floor(secs))
          : null;
    }
  }
});

export const {
  setWelcome,
  setDraft,
  setInterviewState,
  resetSession,
  resetForNewInterview,
  setBanner,
  clearBanner,
  markFreshStart,
  markWelcomeShown,
  setResumePaused,
  bumpResumeSignal,
  resetWelcomeStatusOnLoad,
  setFrozenRemaining
} = sessionSlice.actions;

export default sessionSlice.reducer;
