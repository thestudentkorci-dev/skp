'use client';

export function SkpLogo({ size = 44 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full skp-grad font-extrabold text-white"
      style={{ width: size, height: size, fontSize: size * 0.3 }}
    >
      SKP
    </span>
  );
}

export default function LoadingOverlay({ text = 'Loading...', seconds }: { text?: string; seconds?: number }) {
  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-[#FDF2F8]/95 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <div className="skp-spin">
        <SkpLogo size={72} />
      </div>
      <p className="mt-4 text-sm font-semibold text-[#7C3AED]">{text}</p>
      {seconds ? <p className="mt-1 text-xs text-[#EC4899]">Please wait…</p> : null}
    </div>
  );
}
