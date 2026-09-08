import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, LogOut, Mail, User as UserIcon, Pencil } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AVATARS, getAvatar } from './avatars';
import { AvatarBadge } from './AvatarBadge';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function ProfileSheet({ open, onClose }: Props) {
  const { user, setUser } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState((user as any)?.bio ?? '');
  const [email, setEmail] = useState((user as any)?.email ?? '');
  const [avatar, setAvatar] = useState((user as any)?.avatar ?? 'explorer');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setBio((user as any).bio ?? '');
      setEmail((user as any).email ?? '');
      setAvatar((user as any).avatar ?? 'explorer');
    }
  }, [user, open]);

  if (!user) return null;

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('users')
      .update({
        username: name.trim() || 'User',
        bio: bio.trim() || null,
        email: email.trim() || null,
        avatar,
      } as any)
      .eq('id', user.id);
    setSaving(false);
    if (error) {
      toast.error('Could not save profile');
      return;
    }
    setUser({ ...(user as any), name: name.trim() || 'User', bio, email, avatar });
    toast.success('Profile updated');
    onClose();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onClose();
  };

  const current = getAvatar(avatar);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="ios-card w-full max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain"
          >
            {/* Header banner */}
            <div className={`relative h-28 bg-gradient-to-br ${current.gradient}`}>
              <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,white,transparent_50%)]" />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/30 hover:bg-black/50 text-white backdrop-blur"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
                <AvatarBadge avatarId={avatar} size={84} />
              </div>
            </div>

            <div className="pt-14 px-4 sm:px-6 pb-6 space-y-5">
              <div className="text-center">
                <h2 className="text-xl font-bold">{name || 'Your profile'}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{current.label}</p>
              </div>

              {/* Avatar picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">Choose your avatar</h3>
                  <span className="text-xs text-muted-foreground">{AVATARS.length} characters</span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 p-2 sm:p-3 rounded-2xl bg-accent/30 max-h-56 overflow-y-auto">
                  {AVATARS.map((a) => {
                    const active = a.id === avatar;
                    return (
                      <button
                        key={a.id}
                        onClick={() => setAvatar(a.id)}
                        title={a.label}
                        className={`relative aspect-square rounded-xl bg-gradient-to-br ${a.gradient} flex items-center justify-center transition-all ${
                          active
                            ? 'ring-2 ring-primary scale-110 shadow-lg'
                            : 'hover:scale-105 opacity-90 hover:opacity-100'
                        }`}
                      >
                        <span className="text-lg sm:text-2xl">{a.emoji}</span>
                        {active && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={4} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fields */}
              <div className="space-y-3">
                <Field icon={UserIcon} label="Display name">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-transparent outline-none text-sm font-medium"
                    maxLength={40}
                  />
                </Field>
                <Field icon={Mail} label="Email">
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    type="email"
                    className="w-full bg-transparent outline-none text-sm"
                  />
                </Field>
                <Field icon={Pencil} label="Bio">
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="A few words about you…"
                    rows={2}
                    maxLength={160}
                    className="w-full bg-transparent outline-none text-sm resize-none"
                  />
                </Field>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleSignOut}
                  className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent/70 text-sm font-medium flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function Field({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
        <Icon className="w-3 h-3" /> {label}
      </div>
      <div className="px-3 py-2.5 rounded-xl bg-accent/40 border border-border/40 focus-within:border-primary/60 transition-colors">
        {children}
      </div>
    </label>
  );
}
