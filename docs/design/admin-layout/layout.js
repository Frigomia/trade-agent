/* Users, Usage and limits and Track record on a wide screen, as chosen. Fictional data; no requests.
   Reuses the approved parts in ../admin/adm.js; the track record rows are the ones in ../recommendations/rec.js. */
Object.assign(I, {
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  minus: '<path d="M5 12h14"/>',
  pcirc: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
});

/* ---- Track record data ---- */
const TROWS = [
  ['ASML', 'BUY', '2026-09-30', 'Discovery idea', 'Pending', null, 'unscored', null],
  ['SAP.DE', 'HOLD', '2026-09-05', 'Holdings call', 'Approved', -1.1, 'unscored', null],
  ['AAPL', 'SELL', '2026-09-02', 'Holdings call', 'Approved', 3.4, 'missed', null],
  ['KO', 'BUY', '2026-08-27', 'Discovery idea', 'Dismissed', 1.2, 'matched', '2026-08-26'],
  ['MSFT', 'ADD', '2026-08-20', 'Holdings call', 'Approved', 4.1, 'matched', null],
  ['NVDA', 'TRIM', '2026-08-14', 'Holdings call', 'Approved', -6.2, 'matched', null],
];
const VERDICT = { matched: ['Matched', 'check'], missed: ['Missed', 'x'], unscored: ['Not scored', 'minus'] };
const MEASURE = 'Each percentage is the stock\'s own price change over 20 trading days from the call\'s day, or, when a row says "Measured from", from that earlier close (a discovery idea uses the close its saved snapshot was taken at): no benchmark, no dividends. HOLD and WATCH aren\'t scored, and a company that a later scan found again counts again. A small sample, not a forecast.';
const chipAct = (a) => `<span class="act">${ic(a === 'HOLD' || a === 'TRIM' || a === 'SELL' ? 'minus' : 'pcirc', 'xs')}${a}</span>`;
const moveText = (v) => (v === null ? '—' : `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}%`);
const moveTone = (v) => (v === null ? 'nm' : v < 0 ? 'down' : 'up');
const verdict = (v) => `<span class="vd">${ic(VERDICT[v][1], 'xs')}${VERDICT[v][0]}</span>`;
const from = (d) => (d ? `<small>Measured from the first close on or after ${d}</small>` : '');
const score = (title, calls, scored, matched) => `<section class="score" aria-label="${title}"><h3>${title}</h3><small>${calls} calls, ${scored} scored</small><div class="big">${matched} <span>of ${scored}</span></div><div class="what">calls moved the way the action implied</div><span class="bar"><i style="width:${(matched / scored) * 100}%"></i></span></section>`;
const holdingsScore = () => score('Holdings calls', 4, 3, 2);
const discoveryScore = () => score('Discovery ideas', 2, 1, 1);
const trackList = () => `<ul class="tlist">${TROWS.map(([t, a, d, kind, dec, mv, v, f]) => `<li class="trow"><div class="m"><div class="h"><b>${t}</b>${chipAct(a)}</div><small>${d} · ${kind} · ${dec}</small>${from(f)}</div><div class="r"><b class="${moveTone(mv)}">${moveText(mv)}</b>${verdict(v)}</div></li>`).join('')}</ul>`;
const trackTable = () => `<table class="utab ttab"><thead><tr><th>Company</th><th>Call</th><th>Day</th><th>Source</th><th>Your decision</th><th class="num">20 days later</th><th>Outcome</th></tr></thead><tbody>${TROWS.map(([t, a, d, kind, dec, mv, v, f]) => `<tr><td><b>${t}</b>${from(f)}</td><td>${chipAct(a)}</td><td>${d}</td><td>${kind}</td><td>${dec}</td><td class="num"><b class="${moveTone(mv)}">${moveText(mv)}</b></td><td>${verdict(v)}</td></tr>`).join('')}</tbody></table>`;
const trackHead = () => '<div class="pfh"><div><h1>Track record</h1><div class="sub">How past calls looked 20 trading days later</div></div></div>';

/* ---- shared pieces ---- */
const head2 = (title, button = '') => `<div class="head2"><h1>${title}</h1>${button}</div>`;
const invite = () => `<button class="btn">${ic('plus', 's')}Invite user</button>`;
const PRIVATE = 'You manage access, not data.';
const PRIVATE_USE = 'You manage access, not data. Usage shows how much each person used the service, never what they asked or received.';
const monthTotals = () => ({ runs: USERS.reduce((s, u) => s + u.a[0], 0), chat: USERS.reduce((s, u) => s + u.c[0], 0) });
const people = () => `<div class="only-wide">${list('sam@example.com')}</div><div class="only-narrow phonelist">${list('')}</div>`;
const usageBoth = () => `<div class="only-wide">${usageTable()}</div><div class="only-narrow">${usageCards()}</div>`;
const trackBoth = () => `<div class="tab-wide">${trackTable()}</div><div class="tab-narrow">${trackList()}</div>`;

/* ---- Users and Track record: wide tables, the supporting panel on the right ---- */
const aUsers = () => `${head2('Users', invite())}${info(PRIVATE)}${filter('all')}<div class="a-split"><div class="acol">${people()}</div><div class="only-wide">${detail()}</div></div>`;
const aTrack = () => `${trackHead()}<section class="panel pad"><div class="scores">${holdingsScore()}${discoveryScore()}<p class="note2">${MEASURE}</p></div></section><section class="panel tpanel">${trackBoth()}</section>`;

/* ---- Usage and limits: a rail that stays in view beside the table ---- */
const monthPanel = () => `<section class="panel pad tot"><h2>This month</h2><dl><div><dt>Analysis runs</dt><dd>${monthTotals().runs}</dd></div><div><dt>Chat messages</dt><dd>${monthTotals().chat}</dd></div><div><dt>People near or at a limit</dt><dd>1</dd></div></dl></section>`;
const cUsage = () => `${head2('Usage and limits')}<div class="c-split"><aside class="rail">${monthPanel()}${defaultsPanel()}<p class="note2">${PRIVATE_USE}</p></aside>${usageBoth()}</div>`;

const shell = (on, inner) => {
  const nav = PNAV.map(([k, l, i, b]) => `<div class="nav ${b === 'sub' ? 'sub' : ''} ${k === on ? 'on' : ''}">${ic(i)}${l}${b === 'new' ? '<em>new</em>' : ''}</div>`).join('')
    + `<div class="sect">Administration</div><div class="nav ${on === 'users' ? 'on' : ''}">${ic('users')}Users</div><div class="nav ${on === 'usage' ? 'on' : ''}">${ic('gauge')}Usage &amp; limits</div>`;
  return `<div class="frame"><aside class="side"><div class="brand"><i>${ic('today')}</i>trade-agent</div>${nav}</aside><main class="main co pfx ac ad rc"><div class="fit lay">${inner}</div></main></div>`;
};
document.getElementById('users').innerHTML = shell('users', aUsers());
document.getElementById('usage').innerHTML = shell('usage', cUsage());
document.getElementById('track').innerHTML = shell('track', aTrack());
