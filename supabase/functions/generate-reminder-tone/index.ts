import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const VOICES: Record<string, string> = { male: 'onyx', female: 'shimmer' };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return json({ error: 'Unauthorized' }, 401);
    const userId = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const taskId = typeof body.taskId === 'string' ? body.taskId : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const gender = body.gender === 'male' || body.gender === 'female' ? body.gender : 'female';

    if (!taskId || !message) return json({ error: 'taskId and message are required' }, 400);
    if (message.length > 300) return json({ error: 'Message is too long (max 300 characters)' }, 400);
    if (!LOVABLE_API_KEY) return json({ error: 'AI is not configured' }, 500);

    const ttsRes = await fetch('https://ai.gateway.lovable.dev/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini-tts',
        input: message,
        voice: VOICES[gender],
        instructions:
          'Speak like a friendly, upbeat phone voice assistant announcing a reminder. Clear and brief.',
        response_format: 'mp3',
        stream_format: 'audio',
      }),
    });

    if (!ttsRes.ok) {
      const details = await ttsRes.text().catch(() => '');
      console.error(`TTS failed [${ttsRes.status}]: ${details}`);
      return json({ error: 'Voice generation failed', status: ttsRes.status, details }, ttsRes.status);
    }

    const audio = new Uint8Array(await ttsRes.arrayBuffer());
    const path = `${userId}/${taskId}.mp3`;

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { error: uploadError } = await admin.storage
      .from('reminder-tones')
      .upload(path, audio, { contentType: 'audio/mpeg', upsert: true });

    if (uploadError) {
      console.error('Upload failed:', uploadError.message);
      return json({ error: uploadError.message }, 500);
    }

    const { data: signed } = await admin.storage
      .from('reminder-tones')
      .createSignedUrl(path, 60 * 60);

    return json({ path, previewUrl: signed?.signedUrl ?? null });
  } catch (err) {
    console.error('generate-reminder-tone error:', (err as Error).message);
    return json({ error: (err as Error).message }, 500);
  }
});
