import { useState } from 'react';
import { Mountain } from 'lucide-react';

interface TrailImageProps {
  src?: string;
  alt: string;
  title: string;
  className?: string;
}

export function TrailImage({ src, alt, title, className = '' }: TrailImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#234334] via-[#1B4332] to-[#2D4F40] text-white/90 px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Mountain className="h-7 w-7 mb-2 text-white/80" aria-hidden="true" />
        <span className="font-display text-sm font-medium tracking-tight max-w-[18ch]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
