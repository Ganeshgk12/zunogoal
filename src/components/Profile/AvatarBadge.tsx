import React from 'react';
import { User as UserIcon } from 'lucide-react';
import { useAvatarUrl } from './avatarUrl';

interface Props {
  avatarId?: string | null;
  name?: string | null;
  size?: number;
  ring?: boolean;
  className?: string;
}

export function AvatarBadge({ avatarId, name, size = 32, ring = true, className = '' }: Props) {
  const url = useAvatarUrl(avatarId);
  const initial = (name ?? '').trim().charAt(0).toUpperCase();

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-accent text-foreground/70 shadow-sm ${
        ring ? 'ring-2 ring-offset-1 ring-offset-background ring-border' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      aria-label="Profile picture"
    >
      {url ? (
        <img src={url} alt="Profile" className="w-full h-full object-cover" />
      ) : initial ? (
        <span style={{ fontSize: size * 0.45, lineHeight: 1 }} className="font-semibold">
          {initial}
        </span>
      ) : (
        <UserIcon style={{ width: size * 0.5, height: size * 0.5 }} />
      )}
    </div>
  );
}
