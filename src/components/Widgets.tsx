import { useState } from 'react';

export function AppLogo({ size = 32 }: { size?: number }) {
  const radius = Math.round(size * 0.26);
  return (
    <img
      src="/icon.png"
      alt="Memorium"
      width={size}
      height={size}
      style={{ width: size, height: size, borderRadius: radius }}
      className="shrink-0 object-cover select-none"
    />
  );
}

export function Avatar({
  label,
  size = 34,
  url,
}: {
  label: string;
  size?: number;
  url?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = label.trim() ? label.trim()[0].toUpperCase() : '?';

  if (url && !imgFailed) {
    return (
      <img
        src={url}
        alt={label}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full object-cover bg-[#1E1B4B]"
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
      }}
      className="shrink-0 rounded-full bg-[#1E1B4B] text-[#6366F1] font-bold flex items-center justify-center select-none"
    >
      {initial}
    </div>
  );
}
