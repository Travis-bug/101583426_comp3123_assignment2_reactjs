import { useState } from 'react';
import { getAssetUrl } from '../api/client';

export default function Avatar({ firstName, lastName, picturePath, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed ? getAssetUrl(picturePath) : null;
  const initials = `${(firstName || '?')[0]}${(lastName || '')[0] || ''}`.toUpperCase();

  const sizeClass =
    size === 'lg'
      ? 'h-20 w-20 text-xl'
      : size === 'sm'
      ? 'h-8 w-8 text-xs'
      : 'h-10 w-10 text-sm';

  if (src) {
    return (
      <img
        src={src}
        alt={`${firstName} ${lastName}`}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-slate-800`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500/30 to-violet-500/30 font-semibold text-indigo-200 ring-1 ring-indigo-400/30`}
    >
      {initials}
    </div>
  );
}
