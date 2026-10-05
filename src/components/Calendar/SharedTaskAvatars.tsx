import type { TaskParticipant } from '@/types';
import { AvatarBadge } from '@/components/Profile/AvatarBadge';
import { cn } from '@/lib/utils';

interface SharedTaskAvatarsProps {
  participants?: TaskParticipant[];
  size?: number;
  className?: string;
}

export function SharedTaskAvatars({ participants, size = 18, className }: SharedTaskAvatarsProps) {
  if (!participants || participants.length < 2) return null;

  const visible = participants.slice(0, 3);
  return (
    <span
      className={cn('inline-flex shrink-0 items-center', className)}
      aria-label={`Shared with ${participants.map((person) => person.name).join(', ')}`}
      title={participants.map((person) => person.name).join(' · ')}
    >
      {visible.map((person, index) => (
        <AvatarBadge
          key={person.userId}
          avatarId={person.avatar}
          name={person.name}
          size={size}
          ring={false}
          className={cn('border border-card shadow-sm', index > 0 && '-ml-1.5')}
        />
      ))}
      {participants.length > visible.length && (
        <span
          className="-ml-1.5 inline-flex items-center justify-center rounded-full border border-card bg-muted text-[8px] font-bold text-muted-foreground"
          style={{ width: size, height: size }}
        >
          +{participants.length - visible.length}
        </span>
      )}
    </span>
  );
}