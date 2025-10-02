import React from 'react';

export default function ChatMessage({ from, text }){
  const isUser = from === 'user';
  return (
    <div className={`d-flex mb-2 ${isUser? 'justify-content-end' : ''} fade-in`}>
      <div className={`p-2 rounded-3 ${isUser? 'bg-primary text-white' : 'bg-white border'}`} style={{maxWidth:'80%'}}>
        <div className="small text-muted">{isUser? 'You' : (from==='ai'?'AI':'System')}</div>
        <div>{text}</div>
      </div>
    </div>
  );
}
