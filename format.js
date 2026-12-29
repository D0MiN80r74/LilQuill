export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
export const num = n => n.toLocaleString('en-US');
export const words = n => `${num(n)} ${n === 1 ? 'word' : 'words'}`;
export const minutes = n => n < 60 ? `${n} min` : `${Math.floor(n/60)}h${n%60 ? ' ' + n%60 + 'm' : ''}`;
export const leaves = n => `${num(n)} ${n === 1 ? 'leaf' : 'leaves'}`;
export const percent = value => {
  if (value > 0 && value < .001) return '<0.001%';
  const rounded = value < 100 ? Math.min(99.999, value) : value;
  return num(rounded) + '%';
};
