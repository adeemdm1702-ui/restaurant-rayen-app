import { useState } from 'react';
import { Camera } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  emptyLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  emptyLabel = 'مساحة مخصصة لصورة حقيقية',
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src.trim()) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#EFE7DA] to-[#E6DBCA] p-6 text-center text-[#665852] ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8C9B4] bg-[#FFFDF9]/80 text-[#611624]">
          <Camera className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="font-display text-xs font-bold text-[#4A3B36] max-w-[22ch]">
          {emptyLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
