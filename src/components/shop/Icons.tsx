const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const IconChat = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M4 5.5h16v10.5H10.5L6 20v-4H4z" /></svg>
);
export const IconRupee = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M7 5h10M7 9h10M7 5c4.5 0 6 1.7 6 4s-2 4-6 4l7 6" /></svg>
);
export const IconBox = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M3.5 8 12 4l8.5 4v8L12 20l-8.5-4zM3.5 8 12 12l8.5-4M12 12v8" /></svg>
);
export const IconSpark = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5zM18.5 16.5c.2 1.4.7 1.9 2 2-1.3.2-1.8.7-2 2-.2-1.3-.7-1.8-2-2 1.3-.1 1.8-.6 2-2z" /></svg>
);
export const IconSearch = (p: { className?: string }) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
);
export const IconPlus = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M5 12h14" /><path className="plus-v" d="M12 5v14" /></svg>
);
export const IconInstagram = (p: { className?: string }) => (
  <svg {...base} {...p}><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></svg>
);
export const IconBag = (p: { className?: string }) => (
  <svg {...base} {...p}><path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
);
