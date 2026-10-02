// Builds and sends the "task starting soon" email through the Gmail connector gateway.

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1';
const FROM_NAME = 'GoalPath';
const FROM_ADDRESS = 'noreply.goalpath@gmail.com';

const b64 = (s: string) =>
  btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''));
const header = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);
const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface TaskAlert {
  title: string;
  description?: string | null;
  date: string;
  time?: string | null;
  endTime?: string | null;
  priority?: string | null;
  tag?: string | null;
  appUrl: string;
  userName?: string | null;
}

function prettyDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y) return date;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export function buildTaskAlertHtml(task: TaskAlert): string {
  const when = task.time
    ? `${task.time}${task.endTime ? ` – ${task.endTime}` : ''}`
    : 'All day';
  const priority = (task.priority || 'medium').toLowerCase();
  const priorityColor =
    priority === 'high' ? '#FF3B30' : priority === 'low' ? '#34C759' : '#FF9500';
  const greeting = task.userName ? `Hi ${esc(task.userName)},` : 'Hi there,';

  const row = (label: string, value: string) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #EFEFF2;color:#86868B;font-size:13px;width:110px;">${label}</td>
          <td style="padding:10px 0;border-bottom:1px solid #EFEFF2;color:#1D1D1F;font-size:14px;font-weight:600;">${value}</td>
        </tr>`;

  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#F7F8FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(15,23,42,.08);">
    <tr>
      <td style="background:#0A84FF;padding:26px 28px;">
        <div style="color:rgba(255,255,255,.82);font-size:12px;letter-spacing:.14em;text-transform:uppercase;">GoalPath reminder</div>
        <div style="color:#FFFFFF;font-size:24px;font-weight:700;margin-top:6px;">Ending in 5 minutes</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 16px;color:#1D1D1F;font-size:15px;">${greeting}</p>
        <div style="border:1px solid #EFEFF2;border-left:4px solid ${priorityColor};border-radius:14px;padding:18px 20px;">
          <div style="color:#1D1D1F;font-size:19px;font-weight:700;">${esc(task.title)}</div>
          ${task.description ? `<div style="margin-top:8px;color:#4B5058;font-size:14px;line-height:1.55;">${esc(task.description)}</div>` : ''}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
            ${row('When', esc(prettyDate(task.date)))}
            ${row('Time', esc(when))}
            ${row('Priority', priority.charAt(0).toUpperCase() + priority.slice(1))}
            ${task.tag ? row('Tag', esc(task.tag)) : ''}
          </table>
        </div>
        <div style="text-align:center;margin:26px 0 6px;">
          <a href="${esc(task.appUrl)}" style="display:inline-block;background:#0A84FF;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:600;padding:13px 30px;border-radius:12px;">Open GoalPath</a>
        </div>
        <p style="margin:18px 0 0;color:#86868B;font-size:12.5px;line-height:1.6;text-align:center;">
          You get this email because this task is not set to complete automatically.
        </p>
      </td>
    </tr>
    <tr><td style="background:#F7F8FA;padding:16px 28px;color:#9A9AA0;font-size:11.5px;text-align:center;">Sent by GoalPath · Please do not reply to this message.</td></tr>
  </table>
</body></html>`;
}

export async function sendTaskAlertEmail(to: string, task: TaskAlert): Promise<void> {
  await sendHtmlEmail(to, `Ending in 5 min: ${task.title}`, buildTaskAlertHtml(task));
}

export interface InviteEmail {
  inviterName: string;
  title: string;
  description?: string | null;
  date: string;
  time?: string | null;
  endTime?: string | null;
  acceptUrl: string;
  declineUrl: string;
}

export function buildInviteHtml(i: InviteEmail): string {
  const when = i.time ? `${i.time}${i.endTime ? ` – ${i.endTime}` : ''}` : 'All day';
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#F7F8FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(15,23,42,.08);">
    <tr><td style="background:#0A84FF;padding:26px 28px;">
      <div style="color:rgba(255,255,255,.82);font-size:12px;letter-spacing:.14em;text-transform:uppercase;">GoalPath invitation</div>
      <div style="color:#FFFFFF;font-size:24px;font-weight:700;margin-top:6px;">${esc(i.inviterName)} invited you to a task</div>
    </td></tr>
    <tr><td style="padding:28px;">
      <div style="border:1px solid #EFEFF2;border-left:4px solid #0A84FF;border-radius:14px;padding:18px 20px;">
        <div style="color:#1D1D1F;font-size:19px;font-weight:700;">${esc(i.title)}</div>
        ${i.description ? `<div style="margin-top:8px;color:#4B5058;font-size:14px;line-height:1.55;">${esc(i.description)}</div>` : ''}
        <div style="margin-top:12px;color:#86868B;font-size:13px;">${esc(prettyDate(i.date))} · ${esc(when)}</div>
      </div>
      <div style="text-align:center;margin:26px 0 6px;">
        <a href="${esc(i.acceptUrl)}" style="display:inline-block;background:#0A84FF;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:600;padding:13px 30px;border-radius:12px;margin:4px;">Accept</a>
        <a href="${esc(i.declineUrl)}" style="display:inline-block;background:#F2F2F5;color:#1D1D1F;text-decoration:none;font-size:15px;font-weight:600;padding:13px 30px;border-radius:12px;margin:4px;">Decline</a>
      </div>
      <p style="margin:18px 0 0;color:#86868B;font-size:12.5px;text-align:center;">Once you accept, the task appears in your GoalPath and you both get its reminders.</p>
    </td></tr>
    <tr><td style="background:#F7F8FA;padding:16px 28px;color:#9A9AA0;font-size:11.5px;text-align:center;">Sent by GoalPath · Please do not reply to this message.</td></tr>
  </table>
</body></html>`;
}

export async function sendHtmlEmail(to: string, subject: string, html: string): Promise<void> {
  const lovableKey = Deno.env.get('LOVABLE_API_KEY');
  const gmailKey = Deno.env.get('GOOGLE_MAIL_API_KEY');
  if (!lovableKey || !gmailKey) throw new Error('Gmail connector is not configured');

  const mime = [
    `From: ${header(FROM_NAME)} <${FROM_ADDRESS}>`,
    `To: ${to}`,
    `Subject: ${header(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    '',
    html,
  ].join('\r\n');

  const raw = b64(mime).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      'X-Connection-Api-Key': gmailKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gmail send failed [${res.status}]: ${body}`);
  }
}
