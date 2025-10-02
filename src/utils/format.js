export const fmtTime = (s) => {
  const m = Math.floor(s/60).toString().padStart(2,'0');
  const r = Math.floor(s%60).toString().padStart(2,'0');
  return `${m}:${r}`;
}
