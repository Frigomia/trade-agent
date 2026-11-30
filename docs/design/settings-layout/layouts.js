/* Preferences and Account as settings rows, built from the approved parts in ../account/acct.js. Fictional data. */
const HEAD_P = () => head('Preferences', 'Preferences shape the explanations and the web second opinion. They never change the score or the call.');
const riskP = () => sect('Risk tolerance', 'How bold explanations may be about position size.', riskSeg('moderate'));
const sectorsP = () => sectSect(SECT, false);
const notesP = () => sect('Notes', '', '<textarea class="ta" aria-label="Notes">Prefer broad index funds. No single position over 15%.</textarea><span class="cnt2">54 / 2000</span>');
const looks = '<div class="seg3 wide free" role="group" aria-label="Appearance"><button type="button" class="on" aria-pressed="true">System</button><button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="false">Dark</button></div>';
const looksP = () => sect('Appearance', '', looks);

/* ---- B: settings rows, what it is on the left and the control on the right ---- */
const brow = (title, note, inner) => `<div class="brow"><header><h2>${title}</h2>${note ? `<small>${note}</small>` : ''}</header><div>${inner}</div></div>`;
const bAccount = () => `${head('Account')}<section class="panel sheet">
  ${brow('Profile', '', `<div class="idn2">${identity()}${signout()}</div>`)}
  ${brow('Your usage', 'This month’s allowance.', usage())}
  ${brow('Claude', 'The key Chat and scans use.', claude('ok'))}
  ${brow('Telegram', 'Short messages on weekday mornings.', telegram('connected'))}
  <div class="only-narrow">${brow('More', '', links())}</div>
  <div class="brow only-narrow"><div>${passwordRow(false)}</div></div>
  <div class="only-wide">${brow('Change password', '', password())}</div>
  ${brow('Your data', 'Export, import or delete what you entered.', `<div class="drows">${data()}</div>`)}</section>`;
const bPrefs = () => `${HEAD_P()}<section class="panel sheet">
  ${brow('Risk tolerance', 'How bold explanations may be about position size.', riskP())}
  ${brow('Sectors to avoid', '', sectorsP())}
  ${brow('Notes', '', notesP())}
  ${brow('Contribution plan', 'Your monthly amount prefills the Plan page. Drift is how far a holding may sit from its target weight before Today flags it.', contrib())}
  ${brow('Appearance', 'Applies at once.', looksP())}
  ${brow('Automation', 'Each switch applies at once.', autoSw('analysis', true) + autoSw('discovery', false))}</section>${savebar('dirty')}`;

const page = (on, inner) => acDesktop(on, `<div class="fit lay">${inner}</div>`);
document.getElementById('acc').innerHTML = page('acct', bAccount());
document.getElementById('pref').innerHTML = page('pref', bPrefs());
