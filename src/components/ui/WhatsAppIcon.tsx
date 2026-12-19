/** A plain chat bubble with a handset, standing in for the WhatsApp mark. */
export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z" />
      <path d="M9 8.6c0 3.3 2.9 6.4 6.4 6.4l1.1-1.6-2-1-1 .8a4.4 4.4 0 0 1-2.7-2.7l.8-1-1-2z" fill="currentColor" strokeWidth="1" />
    </svg>
  );
}
