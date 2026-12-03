// Sends a notification to a user's saved WhatsApp number via the connector gateway.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/whatsapp';
export const WHATSAPP_TEMPLATE = 'goalpath_notification';

async function send(body: Record<string, unknown>, lovableKey: string, waKey: string) {
  const res = await fetch(`${GATEWAY_URL}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      'X-Connection-Api-Key': waKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`WhatsApp send failed [${res.status}]: ${text}`);
}

export async function whatsappToUser(
  supabase: SupabaseClient,
  userId: string,
  title: string,
  message: string,
): Promise<boolean> {
  const lovableKey = Deno.env.get('LOVABLE_API_KEY');
  const waKey = Deno.env.get('WHATSAPP_API_KEY');
  if (!lovableKey || !waKey) return false;
  const { data } = await supabase.from('users').select('whatsapp_number').eq('id', userId).maybeSingle();
  const to = (data?.whatsapp_number as string | null)?.replace(/\D/g, '');
  if (!to) return false;
  const t = (title || 'GoalSprint').slice(0, 200);
  const m = (message || '').replace(/\s+/g, ' ').slice(0, 800) || 'Open GoalSprint for details.';
  try {
    // Business-started messages need an approved template; fall back to plain text.
    await send({
      to, type: 'template',
      template: {
        name: WHATSAPP_TEMPLATE, language: { code: 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: t }, { type: 'text', text: m }] }],
      },
    }, lovableKey, waKey);
    return true;
  } catch (err) {
    console.error((err as Error).message);
    try {
      await send({ to, type: 'text', text: { body: `*${t}*\n${m}` } }, lovableKey, waKey);
      return true;
    } catch (err2) {
      console.error((err2 as Error).message);
      return false;
    }
  }
}
