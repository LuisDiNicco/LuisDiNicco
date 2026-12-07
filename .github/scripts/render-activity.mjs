// Animated 3D map of the last 12 months of contributions. One block per day.
// Usage (needs GITHUB_TOKEN): node render-activity.mjs USERNAME OUTPUT.svg
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const LOOP = 16; // seconds per animation cycle
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// from no activity to the most active days: [top, front, side]
const LEVELS = [
  ["#2a129c", "#1d0c78", "#170962"],
  ["#8f7bff", "#6a54ec", "#523ec6"],
  ["#c46cff", "#9c46e2", "#7c32bc"],
  ["#ff5cee", "#cc3cc2", "#a22c9c"],
  ["#ffc2f4", "#f286d0", "#cc64ae"],
];
const ORIGIN = [66, 168];
const WEEK = [13.9, 2.1]; // screen offset from one week to the next
const DAY = [-6.2, 6.8]; // screen offset from one weekday to the next
const n = (v) => Math.round(v * 10) / 10;
const at = (w, d, up = 0) => [ORIGIN[0] + w * WEEK[0] + d * DAY[0], ORIGIN[1] + w * WEEK[1] + d * DAY[1] - up];
const face = (points, fill) => `<path d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z" fill="${fill}"/>`;
const shortDate = (date) => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8))}`;

export function render(days) {
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const best = days.reduce((a, b) => (b.count > a.count ? b : a));
  let streak = 0, longest = 0;
  for (const day of days) {
    streak = day.count ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  const level = (c) => (c === 0 ? 0 : c < 4 ? 1 : c < 8 ? 2 : c < 15 ? 3 : 4);

  // GitHub weeks start on Sunday.
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = [];
  days.forEach((day, i) => {
    const w = Math.floor((i + offset) / 7);
    (weeks[w] ??= []).push({ ...day, weekday: (i + offset) % 7 });
  });

  let css = "";
  let id = 0;
  // Each element appears at its own moment, stays, and fades so the loop restarts.
  const appear = (when, from) => {
    const name = `k${id++}`;
    const a = n((when / LOOP) * 100), b = n(((when + 0.6) / LOOP) * 100);
    css += `@keyframes ${name}{0%,${a}%{opacity:0;transform:${from}}${b}%,93%{opacity:1;transform:none}98%,100%{opacity:0;transform:none}}` +
      `.${name}{animation:${name} ${LOOP}s ease-out infinite}`;
    return name;
  };
  const weekTime = (w) => 0.6 + (w / weeks.length) * 9;

  // an empty floor stays visible; active days rise over it, week by week
  const cube = (w, d, height, colors) => {
    const a = 0, b = 0.86;
    const p = (u, v, up) => at(w + u, d + v, up);
    return face([p(a, b, height), p(b, b, height), p(b, b, 0), p(a, b, 0)], colors[1]) +
      face([p(b, a, height), p(b, b, height), p(b, b, 0), p(b, a, 0)], colors[2]) +
      face([p(a, a, height), p(b, a, height), p(b, b, height), p(a, b, height)], colors[0]);
  };
  const floor = weeks.map((week, w) => week.map((day) => cube(w, day.weekday, 3, LEVELS[0])).join("")).join("");
  const blocks = weeks.map((week, w) => {
    const content = week.filter((d) => d.count).map((d) => cube(w, d.weekday, 7 + 68 * Math.sqrt(d.count / best.count), LEVELS[level(d.count)])).join("");
    return content ? `<g class="${appear(weekTime(w), "translateY(-22px)")}">${content}</g>` : "";
  }).join("\n");

  // month names under the map, each with its total once its weeks are in
  const months = [];
  weeks.forEach((week, w) => week.forEach((day) => {
    const key = day.date.slice(0, 7);
    let month = months.find((m) => m.key === key);
    if (!month) months.push((month = { key, first: w, last: w, total: 0, days: 0 }));
    month.last = w;
    month.total += day.count;
    month.days++;
  }));
  const labels = months.slice(-12).map((m) => {
    const [x, y] = at((m.first + m.last + 1) / 2, 7);
    return `<text x="${n(x)}" y="${n(y + 20)}" class="label">${MONTHS[Number(m.key.slice(5)) - 1]}</text>
<g class="${appear(weekTime(m.last) + 0.2, "translateY(6px)")}"><text x="${n(x)}" y="${n(y + 38)}" class="count">${m.total}</text></g>`;
  }).join("\n");

  const stats = [
    [total.toLocaleString("en-US"), "contributions"],
    [days.filter((d) => d.count).length, "active days"],
    [longest, "day best streak"],
    [best.count, `on ${shortDate(best.date)}, top day`],
  ].map(([value, label], i) => {
    const x = 450 + i * 108;
    return `<g class="${appear(10 + i * 0.5, "translateY(8px)")}"><text x="${x}" y="56" class="value">${value}</text><text x="${x}" y="75" class="label">${label}</text></g>`;
  }).join("\n");

  const legend = LEVELS.map(([color], i) => `<rect x="${60 + i * 18}" y="338" width="13" height="13" rx="3" fill="${color}"/>`).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 847 392" width="847" height="392" role="img" aria-label="${total} contributions in the last 12 months">
<style>
text{font-family:'Segoe UI',Ubuntu,'Helvetica Neue',sans-serif;text-anchor:middle}
.title{font-size:17px;font-weight:600;fill:#fff;text-anchor:start}
.value{font-size:26px;font-weight:700;fill:#ff9df4}
.label{font-size:11.5px;fill:#e3d9ff}
.count{font-size:13px;font-weight:700;fill:#fff}
.left{text-anchor:start}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c12b0"/><stop offset=".45" stop-color="#4316e0"/><stop offset=".75" stop-color="#2a10a4"/><stop offset="1" stop-color="#12084e"/></linearGradient></defs>
<rect width="847" height="392" rx="14" fill="url(#bg)"/>
<text x="24" y="38" class="title">My contributions · last 12 months</text>
<text x="24" y="60" class="label left">Each block is one day. Taller and brighter means more activity.</text>
${stats}
${floor}
${blocks}
${labels}
<text x="24" y="349" class="label left">Less</text>
${legend}
<text x="156" y="349" class="label left">More</text>
<text x="24" y="374" class="label left">Numbers under each month: contributions that month</text>
</svg>
`;
}

async function main() {
  const [login, output] = process.argv.slice(2);
  const query = `query($login:String!){user(login:$login){contributionsCollection{
    contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`;
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "User-Agent": "profile-activity" },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const body = await response.json();
  const calendar = body.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) throw new Error(`GitHub API error: ${JSON.stringify(body.errors ?? body)}`);
  const days = calendar.weeks
    .flatMap((week) => week.contributionDays)
    .map((day) => ({ date: day.date, count: day.contributionCount }));
  writeFileSync(output, render(days));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
