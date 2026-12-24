import { VIEWS } from './cameras.js';
import { noonAltitude } from './config.js';
const $ = id => document.getElementById(id);
const START = Date.UTC(2001, 2, 20), fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const season = d => Math.abs(d) < 3 || d > 362 ? 'Spring equinox' : Math.abs(d - 93) < 4 ? 'Summer solstice' : Math.abs(d - 186.5) < 3 ? 'Autumn equinox' : Math.abs(d - 276) < 4 ? 'Winter solstice' : '';

export function createHud(app) {
  $('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" id="view-${k}" data-view="${k}">${v.name}</button>`).join('');
  $('views').onclick = e => { const k = e.target.closest('button')?.dataset.view; if (k) app.setView(k); };
  const drawer = $('drawer'), more = $('more');
  const open = o => { drawer.hidden = !o; more.setAttribute('aria-expanded', o); more.textContent = o ? 'Close' : 'Layers'; app.layout(); };
  app.closeDrawer = () => open(false);
  more.onclick = () => open(drawer.hidden);
  $('t-cut').onchange = e => app.setCutaway(e.target.checked); $('t-sun').onchange = e => app.setSolar(e.target.checked); $('t-pins').onchange = e => app.setPins(e.target.checked);
  $('day').oninput = e => app.setDay(+e.target.value);
  addEventListener('keydown', e => {
    if (app.observing) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    const v = Object.keys(VIEWS)[+e.key - 1]; if (v) return app.setView(v);
    if (e.key === 'Escape') open(false); const k = e.key.toLowerCase();
    if (k === 'c') app.setCutaway(!app.state.cut); else if (k === 's') app.setSolar(!app.state.solar); else if (k === 'l') app.setPins(!app.state.pins); else if (k === 'o') $('observe').click();
  });
  return {
    sync(s) {
      $('t-cut').checked = s.cut; $('t-sun').checked = s.solar; $('t-pins').checked = s.pins; $('sunbox').hidden = !s.solar; app.layout();
      for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.view === s.view);
      const alt = noonAltitude(s.day), date = fmt.format(START + s.day * 864e5), n = season(s.day);
      $('day').value = Math.round(s.day); $('day').setAttribute('aria-valuetext', date); $('date').textContent = n ? `${date}, ${n.toLowerCase()}` : date; $('alt').textContent = alt.toFixed(1) + '°';
    }
  };
}
