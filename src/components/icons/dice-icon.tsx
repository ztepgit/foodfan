// src/components/icons/dice-icon.tsx
export function DiceIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        className="fill-white"
      />

      {/* dots */}
      <circle cx="8" cy="8" r="1.4" className="fill-slate-900" />
      <circle cx="16" cy="8" r="1.4" className="fill-slate-900" />
      <circle cx="12" cy="12" r="1.4" className="fill-slate-900" />
      <circle cx="8" cy="16" r="1.4" className="fill-slate-900" />
      <circle cx="16" cy="16" r="1.4" className="fill-slate-900" />
    </svg>
  );
}