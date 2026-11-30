/* Preferences and Account with one card per section, as chosen. Fictional data; no requests.
   Reuses the approved parts in ../account/acct.js. Add ?tg=off to see a server without Telegram. */
const TG = new URLSearchParams(location.search).get('tg') === 'off' ? 'unavailable' : 'connected';
const SUB = 'Preferences shape the explanations and the web second opinion. They never change the score or the call.';
const card = (inner, cls = '') => `<section class="panel card ${cls}">${inner}</section>`;
const title = (t, note = '') => `<header><h2>${t}</h2>${note ? `<small>${note}</small>` : ''}</header>`;
/* Drops a part's own card and heading, so a new card can hold it. */
const bare = (html) => `<div class="bare">${html}</div>`;

/* ---- Account parts ---- */
const profile = () => `<div class="who2">${identity()}${signout()}</div>`;
const profileCard = (cls = '') => card(`${title('Profile')}${bare(profile())}`, `profile-card ${cls}`);
const usageCard = (cls = '') => card(bare(usage()), `keep-head ${cls}`);
const claudeCard = (cls = '') => card(bare(claude('ok')), `keep-head ${cls}`);
const telegramCard = (cls = '') => card(bare(telegram(TG)), `keep-head tgcard ${cls}`);
const passwordCard = (cls = '') => `<div class="only-wide cell pw-cell ${cls}">${card(bare(password()), 'keep-head pw3')}</div><div class="only-narrow cell pw-cell">${card(bare(passwordRow(false)), 'rowcard')}</div>`;
const dataCard = (cls = '') => card(`${title('Your data', 'Export, import or delete what you entered.')}${bare(`<div class="drows">${data()}</div>`)}`, `data-card ${cls}`);
const linksCard = () => `<div class="only-narrow cell links-cell">${card(bare(links()), 'rowcard')}</div>`;

/* ---- Preference parts ---- */
const riskCard = (cls = '') => card(bare(sect('Risk tolerance', 'How bold explanations may be about position size.', riskSeg('moderate'))), `keep-head ${cls}`);
const sectorsCard = (cls = '') => card(bare(sectSect(SECT, false)), `keep-head ${cls}`);
const notesCard = (cls = '') => card(bare(sect('Notes', '', '<textarea class="ta" aria-label="Notes">Prefer broad index funds. No single position over 15%.</textarea><span class="cnt2">54 / 2000</span>')), `keep-head ${cls}`);
const planCard = (cls = '') => card(bare(contrib()), `keep-head ${cls}`);
const looks = '<div class="seg3 wide free" role="group" aria-label="Appearance"><button type="button" class="on" aria-pressed="true">System</button><button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="false">Dark</button></div>';
const looksCard = (cls = '') => card(bare(sect('Appearance', 'Applies at once.', looks)), `keep-head ${cls}`);
const autoBoth = (cls = '') => card(`${title('Automation', 'Each switch applies at once.')}${bare(autoSw('analysis', true) + autoSw('discovery', false))}`, cls);

/* ---- The main column and a side column, as Users has them ---- */
const bAccount = () => `${head('Account')}<div class="main-side">
  <div class="col2">${usageCard()}${claudeCard()}${telegramCard('beside')}</div>
  <aside class="col2">${profileCard('narrow')}${linksCard()}${passwordCard()}${dataCard()}</aside></div>`;
const bPrefs = () => `${head('Preferences', SUB)}<div class="main-side">
  <div class="col2">${riskCard()}${sectorsCard()}${notesCard()}${planCard()}</div>
  <aside class="col2 stick">${savebar('dirty')}${looksCard()}${autoBoth()}</aside></div>`;

const page = (on, inner) => acDesktop(on, `<div class="fit lay">${inner}</div>`);
document.getElementById('acc').innerHTML = page('acct', bAccount());
document.getElementById('pref').innerHTML = page('pref', bPrefs());
