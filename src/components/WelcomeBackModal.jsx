import React from 'react';
import { useDispatch } from 'react-redux';
import { setWelcome, markWelcomeShown, setResumePaused, bumpResumeSignal } from '../features/session/sessionSlice';

export default function WelcomeBackModal(){
  const dispatch = useDispatch();

  const closeAndResume = () => {
    // Ensure it's recorded as shown (defensive), unpause, and signal resume.
    dispatch(markWelcomeShown());
    dispatch(setResumePaused(false));
    dispatch(setWelcome(false));
    // Signal the engine to process any pending expiry/advance exactly once.
    dispatch(bumpResumeSignal());
  };

  return (
    <>
      <div className="modal d-block" tabIndex="-1" role="dialog" style={{ zIndex: 1055 }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Welcome Back 👋</h5>
              <button type="button" className="btn-close" onClick={closeAndResume}></button>
            </div>
            <div className="modal-body">
              <p className="mb-2">Your interview session was restored.</p>
              <p className="mb-0 text-muted">
                If time expired while you were away, the unanswered question was marked as <b>[No answer]</b>.
                Click Continue to resume.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={closeAndResume}>Continue</button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" style={{ zIndex: 1050 }} onClick={closeAndResume} />
    </>
  );
}
