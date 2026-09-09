import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const cache = new Map<string, string>();

/**
 * Resolves a stored avatar value into a displayable URL.
 * Values may be a full URL or a path inside the private `avatars` bucket.
 */
export function useAvatarUrl(value?: string | null) {
  const [url, setUrl] = useState<string | null>(() =>
    value && /^https?:\/\//.test(value) ? value : value ? cache.get(value) ?? null : null
  );

  useEffect(() => {
    let active = true;
    if (!value) {
      setUrl(null);
      return;
    }
    if (/^https?:\/\//.test(value)) {
      setUrl(value);
      return;
    }
    const cached = cache.get(value);
    if (cached) {
      setUrl(cached);
      return;
    }
    supabase.storage
      .from('avatars')
      .createSignedUrl(value, 60 * 60 * 24 * 7)
      .then(({ data }) => {
        if (!active || !data?.signedUrl) return;
        cache.set(value, data.signedUrl);
        setUrl(data.signedUrl);
      });
    return () => {
      active = false;
    };
  }, [value]);

  return url;
}

export function primeAvatarUrl(path: string, signedUrl: string) {
  cache.set(path, signedUrl);
}
