export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
export const num = n => n.toLocaleString('en-US');
export const words = n => `${num(n)} ${n === 1 ? 'word' : 'words'}`;
export const minutes = n => n < 60 ? `${n} min` : `${Math.floor(n/60)}h${n%60 ? ' ' + n%60 + 'm' : ''}`;
export const leaves = n => `${num(n)} ${n === 1 ? 'leaf' : 'leaves'}`;
export const percent = value => {
  // Keep small sessions visible and never round up to a finished draft.
  if (value > 0 && value < .1) return '<0.1%';
  if (value > 99.9 && value < 100) return '>99.9%';
  return value.toLocaleString('en-US', {maximumFractionDigits:1}) + '%';
};
