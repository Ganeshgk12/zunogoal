// Email templates, carried over unchanged from supabase/functions/_shared/task-alert-email.ts.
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
        <div style="color:rgba(255,255,255,.82);font-size:12px;letter-spacing:.14em;text-transform:uppercase;">Zuno Goal reminder</div>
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
          <a href="${esc(task.appUrl)}" style="display:inline-block;background:#0A84FF;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:600;padding:13px 30px;border-radius:12px;">Open Zuno Goal</a>
        </div>
        <p style="margin:18px 0 0;color:#86868B;font-size:12.5px;line-height:1.6;text-align:center;">
          You get this email because this task is not set to complete automatically.
        </p>
      </td>
    </tr>
    <tr><td style="background:#F7F8FA;padding:16px 28px;color:#9A9AA0;font-size:11.5px;text-align:center;">Sent by Zuno Goal · Please do not reply to this message.</td></tr>
  </table>
</body></html>`;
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
      <div style="color:rgba(255,255,255,.82);font-size:12px;letter-spacing:.14em;text-transform:uppercase;">Zuno Goal invitation</div>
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
      <p style="margin:18px 0 0;color:#86868B;font-size:12.5px;text-align:center;">Once you accept, the task appears in your Zuno Goal and you both get its reminders.</p>
    </td></tr>
    <tr><td style="background:#F7F8FA;padding:16px 28px;color:#9A9AA0;font-size:11.5px;text-align:center;">Sent by Zuno Goal · Please do not reply to this message.</td></tr>
  </table>
</body></html>`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
export function buildNudgeHtml(name: string, APP_URL: string): string {
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#1D1D1F">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;border:1px solid #E5E7EB;border-radius:20px;overflow:hidden">
<tr><td style="background:#0A84FF;padding:28px 28px;color:#ffffff">
<div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Zuno Goal</div>
<div style="font-size:24px;font-weight:700;margin-top:6px">Your day is still empty</div></td></tr>
<tr><td style="padding:28px">
<p style="font-size:16px;margin:0 0 12px">Hi ${escapeHtml(name)},</p>
<p style="font-size:15px;line-height:1.6;color:#4B5563;margin:0 0 20px">You haven't added any tasks for today yet. Take two minutes to plan your day — even one small task keeps your streak and momentum going.</p>
<a href="${APP_URL}" style="display:inline-block;background:#0A84FF;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">Plan my day</a>
</td></tr>
<tr><td style="padding:16px 28px;background:#F7F8FA;font-size:12px;color:#6B7280">You get this once a day at 11 AM when no tasks are planned.</td></tr>
</table></td></tr></table></body></html>`;
}
