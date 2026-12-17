export const date = (v: string) =>
  new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const fullDate = (v: string) =>
  new Date(v).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
