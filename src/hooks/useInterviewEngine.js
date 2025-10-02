import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { appendChat, setScoreSummary, clearActiveCandidate } from '../features/candidates/candidatesSlice';
import { setInterviewState, resetForNewInterview, setBanner, setResumePaused } from '../features/session/sessionSlice';

const QUESTION_COUNT = 6;
const DUR = { Easy: 20, Medium: 60, Hard: 120 }; // seconds

export default function useInterviewEngine() {
  const dispatch = useDispatch();

  const { interview, resumeSignal } = useSelector(s => ({
    interview: s.session.interview,
    resumeSignal: s.session.resumeSignal,
  }));
  const candidate = useSelector(s => s.candidates.list.find(c => c.id === s.candidates.activeCandidateId));
  
  const prevSignalRef = useRef(resumeSignal);

  const [questions, setQuestions] = useState([]);
  const indexRef = useRef(0);
  const advanceLockRef = useRef(false);
  const timeoutMarkedRef = useRef(new Set());
  const pendingAdvanceRef = useRef(false);
  const [runningKey, setRunningKey] = useState(0);

  // Corrected resume logic: prefer frozen remaining if present
  useEffect(() => {
    const { deadline, pauseStartTime, remainingAtPause } = interview.timers;

    if (resumeSignal > prevSignalRef.current && pauseStartTime) {
      if (Number.isFinite(remainingAtPause)) {
        // Rebuild deadline from frozen remaining (exact resume)
        const newDeadline = Date.now() + Math.max(0, Math.floor(remainingAtPause)) * 1000;
        dispatch(setInterviewState({
          timers: {
            ...interview.timers,
            deadline: newDeadline,
            pauseStartTime: null,
            remainingAtPause: null
          },
        }));
        // Clear backup
        try { localStorage.removeItem('aiia_frozen_remaining'); } catch {}
        dispatch(setResumePaused(false));
      } else {
        // Fallback to old behavior: add pause duration to deadline
        const pauseDuration = Date.now() - pauseStartTime;
        const newDeadline = deadline + pauseDuration;
        dispatch(setInterviewState({
          timers: {
            ...interview.timers,
            deadline: newDeadline,
            pauseStartTime: null,
          },
        }));
        dispatch(setResumePaused(false));
      }
    }

    prevSignalRef.current = resumeSignal;
  }, [resumeSignal, interview.timers, dispatch]);

  const fetchQuestions = useCallback(async () => {
    const res = await api.get('/api/start-interview');
    const qs = (res.data?.data?.questions || []).slice(0, QUESTION_COUNT);
    setQuestions(qs);
  }, []);
  useEffect(() => { fetchQuestions().catch(() => {}); }, [fetchQuestions]);

  useEffect(() => {
    if (interview?.step === 'interview') {
      indexRef.current = Number.isInteger(interview.levelIndex) ? interview.levelIndex : 0;
      advanceLockRef.current = false;
    } else {
      indexRef.current = 0;
      advanceLockRef.current = false;
    }
  }, [interview.step, interview.levelIndex]);

  const setQuestion = useCallback((idx) => {
    const q = questions[idx];
    if (!q) return false;

    const seconds = DUR[q.level] ?? 60;

    dispatch(setInterviewState({
      step: 'interview',
      levelIndex: idx,
      currentQuestion: q,
      timers: { deadline: Date.now() + seconds * 1000, pauseStartTime: null, remainingAtPause: null },
      progress: Math.round((idx / QUESTION_COUNT) * 100)
    }));

    dispatch(appendChat({ from: 'ai', text: q.text, ts: Date.now(), meta: { level: q.level } }));
    setRunningKey(k => k + 1);
    return true;
  }, [dispatch, questions]);
  
  useEffect(() => {
    if (!pendingAdvanceRef.current) return;
    const nextIdx = indexRef.current + 1;
    if (questions[nextIdx]) {
      const ok = setQuestion(nextIdx);
      if (ok) {
        indexRef.current = nextIdx;
        pendingAdvanceRef.current = false;
      }
    }
  }, [questions, setQuestion]);

  const start = useCallback(() => {
    if (!questions.length) return;
    indexRef.current = 0;
    advanceLockRef.current = false;
    timeoutMarkedRef.current = new Set();
    pendingAdvanceRef.current = false;
    const ok = setQuestion(0);
    if (!ok) {
      pendingAdvanceRef.current = true;
    }
  }, [questions, setQuestion]);

  const finish = useCallback(async () => {
    try {
      const transcript = candidate?.chats || [];
      const res = await api.post('/api/score', { chats: transcript });
      const { score, summary } = res.data.data;
      dispatch(setScoreSummary({ score, summary }));
      dispatch(setInterviewState({ step: 'complete', currentQuestion: null, progress: 100, timers: { deadline: null, pauseStartTime: null, remainingAtPause: null } }));
      dispatch(appendChat({ from: 'system', text: `Interview complete. Final Score: ${score}`, ts: Date.now() }));
    } catch {
      dispatch(setInterviewState({ step: 'complete', currentQuestion: null, progress: 100, timers: { deadline: null, pauseStartTime: null, remainingAtPause: null } }));
      dispatch(appendChat({ from: 'system', text: 'Interview complete.', ts: Date.now() }));
    } finally {
      dispatch(setBanner({ type: 'success', text: 'Your interview is complete. Please review the results in the Interviewer tab.' }));
      dispatch(clearActiveCandidate());
      dispatch(resetForNewInterview());
    }
  }, [dispatch, candidate]);

  const advance = useCallback(() => {
    if (advanceLockRef.current) return;
    advanceLockRef.current = true;
    const nextIdx = indexRef.current + 1;
    if (nextIdx >= QUESTION_COUNT) {
      finish().finally(() => { advanceLockRef.current = false; });
      return;
    }
    if (!questions[nextIdx]) {
      pendingAdvanceRef.current = true;
      advanceLockRef.current = false;
      return;
    }
    const ok = setQuestion(nextIdx);
    if (ok) {
      indexRef.current = nextIdx;
    } else {
      pendingAdvanceRef.current = true;
    }
    setTimeout(() => { advanceLockRef.current = false; }, 0);
  }, [finish, setQuestion, questions]);

  const submitAnswer = useCallback((text) => {
    const trimmed = (text ?? '').trim();
    if (!trimmed) return;
    dispatch(appendChat({ from: 'user', text: trimmed, ts: Date.now() }));
    advance();
  }, [dispatch, advance]);

  const onExpire = useCallback(() => {
    const idx = indexRef.current;
    if (!timeoutMarkedRef.current.has(idx)) {
      timeoutMarkedRef.current.add(idx);
      dispatch(appendChat({ from: 'user', text: '[No answer]', ts: Date.now() }));
    }
    advance();
  }, [dispatch, advance]);

  return {
    state: interview,
    runningKey,
    start,
    submitAnswer,
    onExpire
  };
}
