// Sağ üst düğmeler: Sohbet, Oyuncular, SHOP, MENU. Eski HUD düğmeleri gizli durur, bunlar onları tıklar.
import { hudIcon } from '../graphics/HudIcons.js';

const ITEMS = [
  ['Mod menüsü', 'btn-mod'],
  ['Profil', 'hud-xp-box'],
  ['Kodeks', 'btn-growpedia'],
  ['Görevler', 'btn-quests'],
  ['Etkinlik', 'btn-event'],
  ['Mikrofon', 'btn-voice-quick'],
  ['Oyun menüsü', 'btn-menu'],
];
const $ = (id) => document.getElementById(id);

export function setupQuickMenu(game) {
  const host = $('hud-top').parentElement;
  const panel = document.createElement('div');
  panel.id = 'qm';
  panel.className = 'steel';
  panel.hidden = true;
  const info = document.createElement('div');
  info.className = 'qm-info';
  const grid = document.createElement('div');
  grid.className = 'qm-grid';
  const entries = ITEMS.map(([label, id]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.hidden = true;
      $(id).click();
    });
    grid.append(b);
    return [b, id];
  });
  panel.append(info, grid, $('active-mod-bar'), $('active-buff-bar'));

  const toggleMenu = () => {
    info.textContent = `${$('hud-world-name').textContent} · ${$('hud-level-badge').textContent} · Gem ${$('hud-gems').textContent} · Token ${$('hud-tokens').textContent}`;
    for (const [b, id] of entries) b.hidden = $(id).classList.contains('hidden') // mod olmayana mod menüsü yok
      || (id === 'btn-quests' && Boolean(window.FLIXTOPIA_KAPALI)); // kapalı özellik
    panel.hidden = !panel.hidden;
  };

  const bar = document.createElement('div');
  bar.id = 'hud-bar';
  const add = (id, icon, title, label, onClick) => {
    const b = document.createElement('button');
    b.id = id;
    b.className = 'hud-btn steel';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.append(hudIcon(icon));
    if (label) b.append(label);
    b.addEventListener('click', () => {
      if (onClick !== toggleMenu) panel.hidden = true;
      onClick();
    });
    bar.append(b);
  };
  add('hud-btn-chat', 'chat', 'Sohbet (Enter)', '', () => (game.chatOpen ? game.closeChat() : game.openChatInput()));
  add('hud-btn-friends', 'friends', 'Oyuncular', '', () => $('btn-online').click());
  add('hud-btn-shop', 'shop', 'Mağaza', 'SHOP', () => $('btn-store').click());
  add('hud-btn-menu', 'menu', 'Menü', 'MENU', toggleMenu);

  for (const el of [bar, panel]) {
    el.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      e.preventDefault(); // odak düğmede kalırsa Space ile zıplarken yeniden basılır
    });
  }
  host.append(bar, panel);
}
