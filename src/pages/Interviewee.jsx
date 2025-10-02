import React, { useRef } from 'react';
import ResumeUpload from '../components/ResumeUpload';
import ChatMessage from '../components/ChatMessage';
import Timer from '../components/Timer';
import { useDispatch, useSelector } from 'react-redux';
import { createCandidate, appendChat } from '../features/candidates/candidatesSlice';
import { setWelcome, clearBanner, markFreshStart, markWelcomeShown } from '../features/session/sessionSlice';
import useInterviewEngine from '../hooks/useInterviewEngine';

// Define question durations to be used for the timer's display when paused.
const DUR = { Easy: 20, Medium: 60, Hard: 120 };

export default function Interviewee() {
  const dispatch = useDispatch();
  const draft = useSelector(s => s.session.candidateDraft);
  const banner = useSelector(s => s.session.banner);
  // Get the `resumePaused` state from the session slice to control the timer.
  const resumePaused = useSelector(s => s.session.resumePaused);
  const { list, activeCandidateId } = useSelector(s => s.candidates);
  const active = list.find(c => c.id === activeCandidateId);
  const inputRef = useRef();

  // Correctly destructure hook return here
  const { state, runningKey, start, submitAnswer, onExpire } = useInterviewEngine();

  // Calculate the total duration for the current question and any frozen remaining.
  const duration = DUR[state.currentQuestion?.level] ?? 0;
  const pausedRemaining = state?.timers?.remainingAtPause ?? null;

  const canStart = draft.name && draft.email && draft.phone;

  const handleStart = () => {
    if (!canStart) {
      dispatch(appendChat({ from: 'system', text: 'Please fill missing details before starting.', ts: Date.now() }));
      return;
    }
    if (banner) dispatch(clearBanner());
    dispatch(createCandidate({ name: draft.name, email: draft.email, phone: draft.phone, resumeMeta: {} }));
    dispatch(setWelcome(false));
    dispatch(markFreshStart());
    dispatch(markWelcomeShown()); 
    start();
  };

  const handleSend = () => {
    const v = (inputRef.current.value || '').trim();
    if (!v) return;
    submitAnswer(v);
    inputRef.current.value = '';
  };

  const showTranscript = state.step === 'interview';

  return (
    <div className="row g-4">
      <div className="col-lg-4">
        {banner && (
          <div className={`alert alert-${banner.type || 'info'} alert-dismissible fade show`} role="alert">
            {banner.text}
            <button type="button" className="btn-close" onClick={() => dispatch(clearBanner())} aria-label="Close"></button>
          </div>
        )}

        <ResumeUpload />
        <div className="card mt-3">
          <div className="card-body">
            <h6 className="mb-3">Interview Status</h6>
            <div className="d-flex gap-2 align-items-center">
              <span className="badge text-bg-secondary">{state.step?.toUpperCase()}</span>
              {state.currentQuestion && state.timers?.deadline && (
                <Timer
                  deadline={state.timers.deadline}
                  onExpire={onExpire}
                  runningKey={runningKey}
                  isPaused={resumePaused}
                  duration={duration}
                  pausedRemaining={pausedRemaining}
                />
              )}
              <div className="flex-fill">
                <div className="progress" role="progressbar" aria-valuenow={state.progress} aria-valuemin="0" aria-valuemax="100">
                  <div className="progress-bar" style={{ width: `${state.progress}%` }}></div>
                </div>
              </div>
            </div>
            <button
              className="btn btn-primary w-100 mt-3"
              onClick={handleStart}
              disabled={state.step !== 'collect' || !canStart}
            >
              Start Interview
            </button>
          </div>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="card shadow-sm h-100">
          <div className="card-body d-flex flex-column">
            {!showTranscript && (
              <div className="flex-fill d-flex align-items-center justify-content-center text-muted" style={{ minHeight: '200px' }}>
                Ready to start a new interview.
              </div>
            )}
            {showTranscript && (
              <>
                <div className="flex-fill" style={{ overflowY: 'auto', maxHeight: '60vh' }}>
                  {(active?.chats || []).map((m, i) => (
                    <ChatMessage key={i} {...m} />
                  ))}
                </div>
                <div className="mt-3 input-group">
                  <input
                    className="form-control"
                    placeholder="Type your answer..."
                    ref={inputRef}
                    disabled={state.step !== 'interview'}
                  />
                  <button className="btn btn-primary" onClick={handleSend} disabled={state.step !== 'interview'}>
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
