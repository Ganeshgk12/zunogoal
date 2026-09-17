import { supabase } from '@/integrations/supabase/client';
import type {
  Badge,
  DailyGoal,
  FocusSession,
  Habit,
  HabitCompletion,
  Note,
  StreakData,
  Task,
  User,
} from '@/types';

type LongTermGoal = {
  title: string;
  description: string | null;
  status: string;
  start_date: string;
  end_date: string;
  completion_percentage: number | null;
};

type GoalMap = {
  name: string;
  final_destination: string;
  status: string;
  category: string | null;
  xp_earned: number;
  due_date: string | null;
};

export interface ReportInput {
  user: User | null;
  tasks: Task[];
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  dailyGoals: DailyGoal[];
  notes: Note[];
  focusSessions: FocusSession[];
  badges: Badge[];
  streakData: StreakData;
}

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

const dayKey = (d: Date) => d.toISOString().split('T')[0];

function lastNDays(n: number) {
  const out: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

/* ---------------- chart builders (plain inline SVG) ---------------- */

function barChart(data: { label: string; value: number }[], color: string, height = 190) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 720;
  const gap = 6;
  const bw = Math.max(4, (w - gap * (data.length - 1)) / data.length);
  const bars = data
    .map((d, i) => {
      const h = (d.value / max) * (height - 30);
      const x = i * (bw + gap);
      const y = height - h - 18;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(
        d.value > 0 ? 3 : 0,
        h,
      ).toFixed(1)}" rx="3" fill="${color}"><title>${esc(d.label)}: ${d.value}</title></rect>`;
    })
    .join('');
  const labels = data
    .map((d, i) =>
      data.length > 16 && i % Math.ceil(data.length / 12) !== 0
        ? ''
        : `<text x="${(i * (bw + gap) + bw / 2).toFixed(1)}" y="${height - 4}" font-size="9" text-anchor="middle" fill="#8a8f98">${esc(
            d.label,
          )}</text>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" class="chart">${bars}${labels}</svg>`;
}

function lineChart(data: { label: string; value: number }[], color: string, height = 190) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 720;
  const step = data.length > 1 ? w / (data.length - 1) : w;
  const pts = data.map((d, i) => [i * step, height - 18 - (d.value / max) * (height - 34)]);
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${path} L${w},${height - 18} L0,${height - 18} Z`;
  const dots = pts
    .map(
      (p, i) =>
        `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="${color}"><title>${esc(
          data[i].label,
        )}: ${data[i].value}</title></circle>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${w} ${height}" class="chart"><path d="${area}" fill="${color}" opacity="0.12"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>${dots}</svg>`;
}

function donut(parts: { label: string; value: number; color: string }[]) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const r = 60;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const rings = parts
    .map((p) => {
      const len = (p.value / total) * c;
      const el = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${p.color}" stroke-width="26" stroke-dasharray="${len.toFixed(
        2,
      )} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 80 80)"><title>${esc(
        p.label,
      )}: ${p.value}</title></circle>`;
      offset += len;
      return el;
    })
    .join('');
  const legend = parts
    .map(
      (p) =>
        `<li><span class="dot" style="background:${p.color}"></span>${esc(p.label)} <b>${p.value}</b> <em>${pct(
          p.value,
          total,
        )}%</em></li>`,
    )
    .join('');
  return `<div class="donut-wrap"><svg viewBox="0 0 160 160" class="donut">${rings}<text x="80" y="76" text-anchor="middle" font-size="24" font-weight="700" fill="#1d1d1f">${total}</text><text x="80" y="95" text-anchor="middle" font-size="10" fill="#8a8f98">total</text></svg><ul class="legend">${legend}</ul></div>`;
}

function progressRow(label: string, value: number, sub: string, color: string) {
  return `<div class="prow"><div class="prow-head"><span>${esc(label)}</span><b>${value}%</b></div><div class="track"><i style="width:${Math.min(
    100,
    Math.max(0, value),
  )}%;background:${color}"></i></div><small>${esc(sub)}</small></div>`;
}

function heatmap(days: string[], counts: Record<string, number>, color: string) {
  const max = Math.max(1, ...Object.values(counts));
  const cells = days
    .map((d) => {
      const v = counts[d] || 0;
      const o = v === 0 ? 0.07 : 0.22 + (v / max) * 0.78;
      return `<span class="cell" style="background:${color};opacity:${o.toFixed(2)}" title="${d}: ${v}"></span>`;
    })
    .join('');
  return `<div class="heat">${cells}</div>`;
}

/* ---------------- report ---------------- */

export async function buildReportHtml(input: ReportInput): Promise<string> {
  const uid = input.user?.id;
  const mine = <T extends { userId?: string }>(arr: T[]) => arr.filter((x) => !uid || x.userId === uid);

  const tasks = mine(input.tasks);
  const habits = mine(input.habits);
  const completions = mine(input.habitCompletions);
  const goals = mine(input.dailyGoals);
  const notes = mine(input.notes);
  const sessions = mine(input.focusSessions);
  const badges = mine(input.badges);

  let longTerm: LongTermGoal[] = [];
  let maps: GoalMap[] = [];
  if (uid) {
    const [ltg, gm] = await Promise.all([
      supabase
        .from('long_term_goals')
        .select('title, description, status, start_date, end_date, completion_percentage')
        .eq('user_id', uid),
      supabase
        .from('goal_maps')
        .select('name, final_destination, status, category, xp_earned, due_date')
        .eq('user_id', uid),
    ]);
    longTerm = (ltg.data as LongTermGoal[]) || [];
    maps = (gm.data as GoalMap[]) || [];
  }

  const done = tasks.filter((t) => t.completed);
  const days30 = lastNDays(30);
  const days90 = lastNDays(90);

  const completedByDay: Record<string, number> = {};
  done.forEach((t) => {
    const k = (t.completedAt || t.date || '').split('T')[0];
    if (k) completedByDay[k] = (completedByDay[k] || 0) + 1;
  });

  const createdByDay: Record<string, number> = {};
  tasks.forEach((t) => {
    const k = (t.date || '').split('T')[0];
    if (k) createdByDay[k] = (createdByDay[k] || 0) + 1;
  });

  const trend30 = days30.map((d) => ({ label: d.slice(5), value: completedByDay[d] || 0 }));
  const planned30 = days30.map((d) => ({ label: d.slice(5), value: createdByDay[d] || 0 }));

  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekday = weekdayNames.map((n) => ({ label: n, value: 0 }));
  done.forEach((t) => {
    const k = (t.completedAt || t.date || '').split('T')[0];
    if (!k) return;
    const idx = new Date(`${k}T00:00:00`).getDay();
    if (!Number.isNaN(idx)) weekday[idx].value += 1;
  });

  const priority = (['high', 'medium', 'low'] as const).map((p, i) => ({
    label: `${p[0].toUpperCase()}${p.slice(1)} priority`,
    value: tasks.filter((t) => t.priority === p).length,
    color: ['#FF3B30', '#FF9500', '#34C759'][i],
  }));

  const focusMinutes = Math.round(sessions.reduce((s, f) => s + f.duration, 0) / 60);
  const focusByDay: Record<string, number> = {};
  sessions.forEach((f) => {
    const k = (f.completedAt || '').split('T')[0];
    if (k) focusByDay[k] = (focusByDay[k] || 0) + Math.round(f.duration / 60);
  });
  const focusTrend = days30.map((d) => ({ label: d.slice(5), value: focusByDay[d] || 0 }));

  const habitRows = habits
    .map((h) => {
      const hc = completions.filter((c) => c.habitId === h.id);
      const last30 = hc.filter((c) => days30.includes(c.date)).length;
      // current streak
      let streak = 0;
      for (let i = 0; ; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        if (hc.some((c) => c.date === dayKey(d))) streak++;
        else if (i > 0) break;
        else if (!hc.some((c) => c.date === dayKey(d))) break;
      }
      return {
        name: `${h.icon || ''} ${h.name}`.trim(),
        color: h.color || '#0A84FF',
        last30,
        rate: pct(last30, 30),
        total: hc.length,
        streak,
      };
    })
    .sort((a, b) => b.rate - a.rate);

  const habitCountsByDay: Record<string, number> = {};
  completions.forEach((c) => {
    habitCountsByDay[c.date] = (habitCountsByDay[c.date] || 0) + 1;
  });

  const goalsDone = goals.filter((g) => g.completed).length;
  const completionRate = pct(done.length, tasks.length);
  const generated = new Date();

  const kpi = (label: string, value: string, sub: string, accent: string) =>
    `<div class="kpi"><span class="kpi-bar" style="background:${accent}"></span><small>${esc(
      label,
    )}</small><strong>${esc(value)}</strong><em>${esc(sub)}</em></div>`;

  const ltgSection = longTerm.length
    ? longTerm
        .map((g) =>
          progressRow(
            g.title,
            Math.round(g.completion_percentage || 0),
            `${g.status} · ${g.start_date} → ${g.end_date}`,
            '#0A84FF',
          ),
        )
        .join('')
    : '<p class="empty">No long-term goals recorded yet.</p>';

  const mapSection = maps.length
    ? `<table><thead><tr><th>Journey</th><th>Destination</th><th>Status</th><th>XP</th><th>Due</th></tr></thead><tbody>${maps
        .map(
          (m) =>
            `<tr><td>${esc(m.name)}</td><td>${esc(m.final_destination)}</td><td><span class="tag">${esc(
              m.status,
            )}</span></td><td>${m.xp_earned}</td><td>${esc(m.due_date || '—')}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '<p class="empty">No goal journeys created yet.</p>';

  const habitTable = habitRows.length
    ? `<table><thead><tr><th>Habit</th><th>30-day rate</th><th>Done (30d)</th><th>Current streak</th><th>All time</th></tr></thead><tbody>${habitRows
        .map(
          (h) =>
            `<tr><td>${esc(h.name)}</td><td><div class="mini-track"><i style="width:${h.rate}%;background:${
              h.color
            }"></i></div><b>${h.rate}%</b></td><td>${h.last30}</td><td>${h.streak} d</td><td>${h.total}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '<p class="empty">No habits tracked yet.</p>';

  const badgeList = badges.length
    ? `<div class="badges">${badges
        .map((b) => `<span class="badge">🏆 ${esc(b.type.replace(/_/g, ' '))}</span>`)
        .join('')}</div>`
    : '<p class="empty">No badges earned yet.</p>';

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Progress Report — ${esc(input.user?.name || 'My productivity')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Figtree:wght@400;500;600&display=swap" rel="stylesheet">
<style>
:root{--bg:#F7F8FA;--card:#FFFFFF;--ink:#1D1D1F;--muted:#8A8F98;--blue:#0A84FF;--green:#34C759;--orange:#FF9500;--purple:#AF52DE;--pink:#FF2D55;--line:#E9EBEF}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Figtree,system-ui,sans-serif;line-height:1.5}
h1,h2,h3{font-family:Outfit,system-ui,sans-serif;margin:0}
.wrap{max-width:1080px;margin:0 auto;padding:40px 20px 72px}
header{background:linear-gradient(135deg,#0A84FF,#AF52DE);color:#fff;border-radius:24px;padding:36px 32px;margin-bottom:24px}
header h1{font-size:34px;letter-spacing:-.5px}
header p{margin:8px 0 0;opacity:.9;font-size:14px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;margin-bottom:24px}
.kpi{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 18px 16px;overflow:hidden}
.kpi-bar{position:absolute;inset:0 auto 0 0;width:4px}
.kpi small{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.6px}
.kpi strong{display:block;font-family:Outfit;font-size:30px;margin:6px 0 2px}
.kpi em{font-style:normal;color:var(--muted);font-size:12px}
section{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:24px;margin-bottom:22px}
section h2{font-size:19px;margin-bottom:4px}
section .hint{color:var(--muted);font-size:13px;margin:0 0 18px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:22px}
@media(max-width:820px){.grid2{grid-template-columns:1fr}.wrap{padding:20px 12px 48px}}
.chart{width:100%;height:190px;display:block}
.donut-wrap{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.donut{width:160px;height:160px}
.legend{list-style:none;padding:0;margin:0;font-size:14px}
.legend li{margin:6px 0}
.legend em{color:var(--muted);font-style:normal}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}
.prow{margin-bottom:16px}
.prow-head{display:flex;justify-content:space-between;font-weight:600;font-size:14px;margin-bottom:6px}
.track,.mini-track{background:#EEF0F4;border-radius:99px;overflow:hidden}
.track{height:10px}.mini-track{height:7px;width:120px;display:inline-block;vertical-align:middle;margin-right:8px}
.track i,.mini-track i{display:block;height:100%;border-radius:99px}
.prow small{color:var(--muted);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;color:var(--muted);font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.5px;padding:8px 10px;border-bottom:1px solid var(--line)}
td{padding:11px 10px;border-bottom:1px solid var(--line)}
tr:last-child td{border-bottom:none}
.tag{background:#EEF4FF;color:var(--blue);border-radius:99px;padding:3px 10px;font-size:12px;font-weight:600}
.heat{display:flex;flex-wrap:wrap;gap:4px}
.cell{width:13px;height:13px;border-radius:3px}
.badges{display:flex;flex-wrap:wrap;gap:8px}
.badge{background:#FFF6E5;color:#8A5B00;border-radius:99px;padding:6px 14px;font-size:13px;font-weight:600}
.empty{color:var(--muted);font-size:14px;margin:0}
footer{text-align:center;color:var(--muted);font-size:12px;margin-top:26px}
</style></head>
<body><div class="wrap">
<header>
  <h1>${esc(input.user?.name || 'My')} · Progress Report</h1>
  <p>Generated ${generated.toLocaleString()} · covering all recorded activity</p>
</header>

<div class="kpis">
  ${kpi('Tasks completed', String(done.length), `${completionRate}% of ${tasks.length} tasks`, '#34C759')}
  ${kpi('Current streak', `${input.streakData.currentStreak} d`, `Best ${input.streakData.longestStreak} days`, '#FF9500')}
  ${kpi('Focus time', `${focusMinutes} min`, `${sessions.length} sessions`, '#0A84FF')}
  ${kpi('Habits tracked', String(habits.length), `${completions.length} check-ins`, '#AF52DE')}
  ${kpi('Daily goals hit', String(goalsDone), `of ${goals.length} set`, '#FF2D55')}
  ${kpi('Notes written', String(notes.length), `${notes.filter((n) => n.pinned).length} pinned`, '#5AC8FA')}
</div>

<section>
  <h2>Task completion — last 30 days</h2>
  <p class="hint">How many tasks you finished each day.</p>
  ${lineChart(trend30, '#0A84FF')}
</section>

<div class="grid2">
  <section>
    <h2>Planned vs finished</h2>
    <p class="hint">Tasks scheduled per day over the last 30 days.</p>
    ${barChart(planned30, '#AF52DE')}
  </section>
  <section>
    <h2>Best days of the week</h2>
    <p class="hint">Completed tasks grouped by weekday.</p>
    ${barChart(weekday, '#34C759')}
  </section>
</div>

<div class="grid2">
  <section>
    <h2>Priority mix</h2>
    <p class="hint">How your workload is distributed.</p>
    ${donut(priority)}
  </section>
  <section>
    <h2>Overall progress</h2>
    <p class="hint">Key ratios at a glance.</p>
    ${progressRow('Task completion', completionRate, `${done.length} of ${tasks.length} tasks done`, '#34C759')}
    ${progressRow('Daily goals', pct(goalsDone, goals.length), `${goalsDone} of ${goals.length} goals achieved`, '#FF2D55')}
    ${progressRow(
      'Habit consistency (30d)',
      pct(
        completions.filter((c) => days30.includes(c.date)).length,
        Math.max(1, habits.length * 30),
      ),
      `${completions.filter((c) => days30.includes(c.date)).length} check-ins in the last 30 days`,
      '#AF52DE',
    )}
  </section>
</div>

<section>
  <h2>Focus minutes — last 30 days</h2>
  <p class="hint">Time spent in focus sessions each day.</p>
  ${barChart(focusTrend, '#0A84FF')}
</section>

<section>
  <h2>Habit activity — last 90 days</h2>
  <p class="hint">Darker squares mean more habits completed that day.</p>
  ${heatmap(days90, habitCountsByDay, '#34C759')}
</section>

<section>
  <h2>Habits</h2>
  <p class="hint">Consistency per habit.</p>
  ${habitTable}
</section>

<section>
  <h2>Long-term goals</h2>
  <p class="hint">Progress toward each long-term goal.</p>
  ${ltgSection}
</section>

<section>
  <h2>Goal journeys</h2>
  <p class="hint">Your goal maps and the experience earned.</p>
  ${mapSection}
</section>

<section>
  <h2>Achievements</h2>
  <p class="hint">Badges you have earned so far.</p>
  ${badgeList}
</section>

<footer>This report was generated on your device from your own activity. It contains no account, security or system information.</footer>
</div></body></html>`;
}
