import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { selectCandidate } from '../features/candidates/candidatesSlice';

export default function Interviewer(){
  const { list, activeCandidateId } = useSelector(s => s.candidates);
  const dispatch = useDispatch();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('score');

  const filtered = useMemo(()=>{
    const q = query.toLowerCase();
    const arr = list.filter(c => [c.name,c.email,c.phone].join(' ').toLowerCase().includes(q));
    return arr.sort((a,b)=> (b[sortBy]||0) - (a[sortBy]||0));
  },[list, query, sortBy]);

  const active = list.find(c=>c.id===activeCandidateId);

  return (
    <div className="row g-4">
      <div className="col-lg-5">
        <div className="card">
          <div className="card-body">
            <div className="d-flex gap-2 mb-2">
              <input className="form-control" placeholder="Search candidates" value={query} onChange={e=>setQuery(e.target.value)} />
              <select className="form-select" value={sortBy} onChange={e=>setSortBy(e.target.value)}>
                <option value="score">Sort by Score</option>
                <option value="createdAt">Sort by Created</option>
              </select>
            </div>
            <div className="table-responsive" style={{maxHeight:'65vh', overflowY:'auto'}}>
              <table className="table table-hover align-middle">
                <thead><tr><th>Name</th><th>Score</th><th>Summary</th></tr></thead>
                <tbody>
                  {filtered.map(c=>(
                    <tr key={c.id} onClick={()=>dispatch(selectCandidate(c.id))} role="button" className={c.id===activeCandidateId?'table-primary':''}>
                      <td>{c.name}</td>
                      <td>{c.score ?? '-'}</td>
                      <td className="small text-muted">{c.summary || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div className="col-lg-7">
        <div className="card h-100">
          <div className="card-body">
            {!active && <div className="text-muted">Select a candidate to view details</div>}
            {active && (
              <>
                <h5>{active.name} <span className="badge text-bg-dark ms-2">{active.score ?? '-'}</span></h5>
                <div className="text-muted mb-2">{active.email} · {active.phone}</div>
                <p>{active.summary || 'No summary yet.'}</p>
                <hr/>
                <h6>Conversation</h6>
                <ol className="small">
                  {active.chats.map((m,i)=>(
                    <li key={i}><b>{m.from}:</b> {m.text}</li>
                  ))}
                </ol>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
