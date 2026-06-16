import React from 'react';
import { getAvatar } from './avatars';

interface Props {
  avatarId?: string | null;
  size?: number;
  ring?: boolean;
  className?: string;
}

export function AvatarBadge({ avatarId, size = 32, ring = true, className = '' }: Props) {
  const a = getAvatar(avatarId);
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full bg-gradient-to-br ${a.gradient} shadow-lg ${
        ring ? `ring-2 ring-offset-1 ring-offset-background ${a.ring}` : ''
      } ${className}`}
      style={{ width: size, height: size }}
      aria-label={a.label}
    >
      <span style={{ fontSize: size * 0.55, lineHeight: 1 }}>{a.emoji}</span>
    </div>
  );
}
