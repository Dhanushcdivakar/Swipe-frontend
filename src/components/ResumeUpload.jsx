import React, { useRef, useState, useEffect } from 'react';
import api from '../services/api';
import * as pdfjsLib from 'pdfjs-dist';
import { useDispatch, useSelector } from 'react-redux';
import { setDraft } from '../features/session/sessionSlice';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

/** ---------- Helpers / Heuristics ---------- */
const isValidEmail = (s) => {
  if (!s) return false;
  const at = s.indexOf("@");
  const dot = s.lastIndexOf(".");
  return at > 0 && dot > at + 1 && dot < s.length - 1;
};
const normalizePhone = (s) => {
  if (!s) return "";
  const plus = s.trim().startsWith("+") ? "+" : "";
  const digits = s.replace(/[Oo]/g, "0").replace(/[^\d]/g, "");
  return plus + digits;
};
const isValidPhone = (s) => {
  if (!s) return false;
  const len = s.replace("+", "").length;
  return len >= 10 && len <= 15;
};
function normalizeEmailObfuscations(s) {
  let t = s;
  t = t.replace(/mailto:\s*/gi, "");
  t = t.replace(/\[(at|dot)\]/gi, (_, p) => (p.toLowerCase() === "at" ? "@" : "."));
  t = t.replace(/\((at|dot)\)/gi, (_, p) => (p.toLowerCase() === "at" ? "@" : "."));
  t = t.replace(/\{(at|dot)\}/gi, (_, p) => (p.toLowerCase() === "at" ? "@" : "."));
  t = t.replace(/\s+(?:at)\s+/gi, "@");
  t = t.replace(/\s+(?:dot)\s+/gi, ".");
  t = t.replace(/\s*@\s*/g, "@");
  t = t.replace(/\s*\.\s*/g, ".");
  return t;
}
const BAD_NAME_RE =
  /(email|mail|gmail|phone|mobile|contact|tel|linkedin|github|portfolio|www|http|address|city|state|pincode|pin code|resume|cv|objective|summary)/i;
const toTitle = (s) =>
  s
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, c) => c.toUpperCase())
    .replace(/\b(Mc|Mac)([A-Z])/g, (m, p1, p2) => p1 + p2);
const looksLikeName = (s) => {
  if (!s) return false;
  if (BAD_NAME_RE.test(s)) return false;
  if (/[0-9@|/\\]/.test(s)) return false;
  if (s.length < 3 || s.length > 60) return false;
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 4) return false;
  const isAllCaps = s === s.toUpperCase();
  const isTitleish = parts.every(
    (w) => /^[A-Za-z][a-z'-.]*$/.test(w) && w[0] === w[0].toUpperCase()
  );
  return isAllCaps || isTitleish;
};

/** --- EXTRA: header-name sniff for flattened PDFs (like KEERTHAN M before Email) --- */
function tryExtractHeaderName(raw) {
  if (!raw) return "";
  // Normalize spaces, keep first ~500 chars (header zone)
  const head = raw.replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);

  // Stop at common separators that usually follow the name
  const stopIdx = (() => {
    const idxs = [
      head.search(/\bEmail\b/i),
      head.search(/\bE-mail\b/i),
      head.search(/\bMail\b/i),
      head.search(/\bPhone\b/i),
      head.search(/\bMobile\b/i),
      head.indexOf('|'),
      head.indexOf('LinkedIn'),
      head.indexOf('Github'),
      head.indexOf('GitHub')
    ].filter(x => x > 0);
    return idxs.length ? Math.min(...idxs) : -1;
  })();

  let candidate = stopIdx > 0 ? head.slice(0, stopIdx).trim() : head.trim();

  // Sometimes there's leading labels like "Resume" / "Curriculum Vitae" – strip them
  candidate = candidate.replace(/\b(Resume|Curriculum\s+Vitae|CV)\b[:\-]?\s*/i, '').trim();

  // Collapse leftover punctuation
  candidate = candidate.replace(/^[|,\-–—\s]+|[|,\-–—\s]+$/g, '').trim();

  // Guardrails: only take 2–4 tokens
  const tokens = candidate.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2 && tokens.length <= 4) {
    const nameGuess = candidate === candidate.toUpperCase() ? toTitle(candidate) : candidate;
    if (looksLikeName(nameGuess)) return nameGuess;
  }

  // Another attempt: first two tokens only (handles "KEERTHAN M Bengaluru")
  if (tokens.length >= 2) {
    const firstTwo = tokens.slice(0, 2).join(' ');
    const nameGuess2 = firstTwo === firstTwo.toUpperCase() ? toTitle(firstTwo) : firstTwo;
    if (looksLikeName(nameGuess2)) return nameGuess2;
  }

  return "";
}

function extractFieldsFromText(raw) {
  const cleaned = (raw || "").replace(/\u00A0/g, " ");
  const rawLines = cleaned.split(/\r?\n/);
  const lines = rawLines
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const emailLines = rawLines.map((l) =>
    normalizeEmailObfuscations(l.replace(/\u00A0/g, " "))
  );
  const emailText = emailLines.join("\n");

  // EMAIL
  const strictEmail = emailText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const emailNearLabel = (() => {
    for (let i = 0; i < Math.min(emailLines.length, 40); i++) {
      if (/email|e-mail|mail id/i.test(emailLines[i])) {
        const m1 = emailLines[i].match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
        if (m1) return m1[0];
      }
    }
    return null;
  })();
  let email = emailNearLabel || strictEmail?.[0] || "";
  if (!isValidEmail(email)) email = "";

  // PHONE
  const phoneNearLabel = (() => {
    for (let i = 0; i < Math.min(lines.length, 40); i++) {
      if (/(phone|mobile|contact|tel)\b/i.test(lines[i])) {
        const m = lines[i].match(/(\+?\d[\d\s\-().]{7,}\d)/g);
        if (m?.length) {
          const candidates = m
            .map(normalizePhone)
            .filter(isValidPhone)
            .sort((a, b) => {
              const aw = a.startsWith("+91") || a.replace("+", "").length === 10 ? 1 : 0;
              const bw = b.startsWith("+91") || b.replace("+", "").length === 10 ? 1 : 0;
              if (bw !== aw) return bw - aw;
              return b.replace("+", "").length - a.replace("+", "").length;
            });
          if (candidates[0]) return candidates[0];
        }
      }
    }
    return null;
  })();

  let phone = phoneNearLabel || "";
  if (!phone) {
    const phoneCandidates = [];
    for (let i = 0; i < Math.min(lines.length, 80); i++) {
      const matches = lines[i].match(/(\+?\d[\d\s\-().]{7,}\d)/g);
      if (matches) phoneCandidates.push(...matches);
    }
    if (phoneCandidates.length) {
      phone =
        phoneCandidates
          .map(normalizePhone)
          .filter(isValidPhone)
          .sort((a, b) => {
            const aw = a.startsWith("+91") || a.replace("+", "").length === 10 ? 1 : 0;
            const bw = b.startsWith("+91") || b.replace("+", "").length === 10 ? 1 : 0;
            if (bw !== aw) return bw - aw;
            return b.replace("+", "").length - a.replace("+", "").length;
          })[0] || "";
    }
  }

  // NAME
  // 1) Header sniff specifically for flattened PDFs (fixes "KEERTHAN M" case)
  let name = tryExtractHeaderName(raw);

  // 2) Label-based
  if (!name) {
    const label = cleaned.match(/Name\s*[:\-]?\s*([A-Za-z ,.'-]{3,})/i);
    if (label && looksLikeName(label[1].trim())) name = label[1].trim();
  }

  // 3) Top-lines heuristic
  if (!name) {
    for (let i = 0; i < Math.min(lines.length, 12); i++) {
      const l = lines[i];
      if (looksLikeName(l)) {
        name = l === l.toUpperCase() ? toTitle(l) : l;
        break;
      }
    }
  }

  // 4) Fallback from email local-part
  if (!name && email) {
    const local = email.split("@")[0];
    const pieces = local.split(/[._-]+/).filter(Boolean);
    if (pieces.length >= 2) {
      const guess = pieces.slice(0, 3).map(toTitle).join(" ");
      if (looksLikeName(guess)) name = guess;
    }
  }

  return { name: name || "", email, phone };
}

/** Keep page separation, but also try to preserve line breaks roughly.
 * We approximate a new line when X position strongly decreases (common in flattened PDFs).
 */
async function readPdfText(file){
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
  let all = '';
  for (let p=1; p<=pdf.numPages; p++){
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let line = '';
    let lastX = null;
    content.items.forEach(it => {
      const str = (it.str || '').replace(/\s+/g, ' ').trim();
      if (!str) return;
      const x = Array.isArray(it.transform) ? it.transform[4] : null;
      // Heuristic: if text jumps left significantly, start a new "line"
      if (lastX != null && x != null && x + 10 < lastX) {
        all += line.trim() + '\n';
        line = '';
      }
      lastX = x;
      line += (line ? ' ' : '') + str;
    });
    if (line) all += line.trim() + '\n';
  }
  return all;
}

export default function ResumeUpload(){
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const draft = useSelector(s => s.session.candidateDraft);
  const step = useSelector(s => s.session.interview.step);
  const dispatch = useDispatch();
  const fileRef = useRef(null);

  // Reset file input when we go back to collect (after a finish/reset)
  useEffect(() => {
    if (step === 'collect' && fileRef.current) {
      fileRef.current.value = '';
    }
  }, [step]);

  const onFile = async (e) => {
    setErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      let fields = { name:'', email:'', phone:'' };

      if (file.type === 'application/pdf') {
        const txt = await readPdfText(file);
        fields = extractFieldsFromText(txt);
      } else if (file.name.toLowerCase().endsWith('.docx')) {
        const form = new FormData();
        form.append('resume', file);
        const res = await api.post('/api/parse-resume', form, { headers: { 'Content-Type': 'multipart/form-data' } });
        fields = res.data?.data || fields;
      } else {
        throw new Error('Unsupported file type. Upload PDF or DOCX.');
      }

      dispatch(setDraft(fields));
    } catch (e) {
      setErr(e.message || 'Failed to parse resume');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card shadow-sm fade-in">
      <div className="card-body">
        <h5 className="card-title">Upload Resume</h5>
        <p className="text-muted small">PDF preferred. DOCX is supported via backend parsing.</p>
        <input ref={fileRef} type="file" className="form-control" accept=".pdf,.docx" onChange={onFile} disabled={loading} />
        {loading && <div className="mt-2 spinner-border" role="status"></div>}
        {err && <div className="alert alert-danger mt-3">{err}</div>}
        <div className="row mt-3 g-3">
          <div className="col-md-4">
            <label className="form-label">Name</label>
            <input className="form-control" value={draft.name} onChange={e=>dispatch(setDraft({name: e.target.value}))} />
          </div>
          <div className="col-md-4">
            <label className="form-label">Email</label>
            <input className="form-control" value={draft.email} onChange={e=>dispatch(setDraft({email: e.target.value}))} />
          </div>
          <div className="col-md-4">
            <label className="form-label">Phone</label>
            <input className="form-control" value={draft.phone} onChange={e=>dispatch(setDraft({phone: e.target.value}))} />
          </div>
        </div>
      </div>
    </div>
  );
}
