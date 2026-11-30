import * as webjsx from '../../vendor/webjsx/index.js';
const h = webjsx.createElement;

const ALLOW_LABELS = { all: 'Everyone', mods: 'Moderators and up', admins: 'Admins only', people: 'Specific people' };
const ui = { confirm: null, drag: null, people: null, name: '', allow: 'all' };

const allowKind = (clip) => (Array.isArray(clip.allow) ? 'people' : clip.allow);
const seconds = (ms) => (ms / 1000).toFixed(1) + ' s';
const button = (key, label, onclick, extra = '') => h('div', { key, class: 'ds-g3-evb ds-g3-evb-ghost ds-g3-sbm-btn' + extra, role: 'button', tabindex: '0', onclick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onclick(e); } } }, label);

const allowSelect = (value, onchange, label) => h('select', { class: 'ds-g3-langsel ds-g3-sbm-allow', 'aria-label': label, onchange: (e) => onchange(e.target.value) },
    Object.entries(ALLOW_LABELS).map(([k, text]) => h('option', { key: k, value: k, selected: k === value }, text)));

const reorderTo = (mine, fromKey, toKey, acts) => {
    const keys = mine.map((c) => c.key);
    const from = keys.indexOf(fromKey);
    const to = keys.indexOf(toKey);
    if (from < 0 || to < 0 || from === to) return;
    keys.splice(to, 0, keys.splice(from, 1)[0]);
    acts.soundboardReorder && acts.soundboardReorder(keys);
};

const peopleList = (clip, members, acts) => {
    const chosen = new Set(Array.isArray(clip.allow) ? clip.allow : []);
    return h('div', { key: 'pp-' + clip.key, class: 'ds-g3-sbm-people', role: 'group', 'aria-label': 'who may play ' + clip.name },
        members.length ? members.map((m) => h('label', { key: m.id, class: 'ds-g3-sbm-person' },
            h('input', { type: 'checkbox', checked: chosen.has(m.id), onchange: (e) => {
                const next = new Set(chosen);
                if (e.target.checked) next.add(m.id); else next.delete(m.id);
                acts.soundboardAllow && acts.soundboardAllow(clip.key, [...next]);
            } }), m.name)) : h('p', { class: 'ds-g3-hint' }, 'no other members are loaded yet'));
};

const mineRow = (clip, i, mine, sb, acts, onRender) => {
    const kind = ui.people === clip.key ? 'people' : allowKind(clip);
    return h('div', { key: clip.key, class: 'ds-g3-sbm-item', 'data-name': clip.name },
        h('div', {
            class: 'ds-g3-sbm-row', draggable: 'true', 'data-clip': clip.key,
            ondragstart: (e) => { ui.drag = clip.key; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', clip.key); } },
            ondragover: (e) => { e.preventDefault(); },
            ondrop: (e) => { e.preventDefault(); const from = ui.drag; ui.drag = null; if (from) reorderTo(mine, from, clip.key, acts); },
            onkeydown: (e) => { if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); acts.soundboardMove && acts.soundboardMove(clip.key, e.key === 'ArrowUp' ? -1 : 1); } },
        },
        h('input', { class: 'ds-g3-fi ds-g3-sbm-name', maxlength: '32', value: clip.name, 'aria-label': 'clip name', onchange: (e) => acts.soundboardRename && acts.soundboardRename(clip.key, e.target.value) }),
        h('span', { class: 'ds-g3-sbm-dur' }, seconds(clip.durMs)),
        allowSelect(kind, (val) => {
            if (val === 'people') { ui.people = clip.key; onRender && onRender(); return; }
            ui.people = null;
            acts.soundboardAllow && acts.soundboardAllow(clip.key, val);
        }, 'who may play ' + clip.name),
        h('div', { class: 'ds-g3-sbm-acts' },
            button('pv', 'Preview', () => acts.soundboardPreview && acts.soundboardPreview(clip.key)),
            button('up', 'Move up', () => acts.soundboardMove && acts.soundboardMove(clip.key, -1), i === 0 ? ' ds-g3-evb-off' : ''),
            button('dn', 'Move down', () => acts.soundboardMove && acts.soundboardMove(clip.key, 1), i === mine.length - 1 ? ' ds-g3-evb-off' : ''),
            button('rm', ui.confirm === clip.key ? 'Press again to remove' : 'Remove', () => {
                if (ui.confirm === clip.key) { ui.confirm = null; acts.soundboardRemove && acts.soundboardRemove(clip.key); } else { ui.confirm = clip.key; onRender && onRender(); }
            }, ui.confirm === clip.key ? ' ds-g3-evb-armed' : ''))),
        kind === 'people' ? peopleList(clip, sb.members || [], acts) : null);
};

const otherRow = (clip, sb, acts) => h('div', { key: clip.key, class: 'ds-g3-sbm-item' + (clip.hidden ? ' ds-g3-sbm-hidden' : ''), 'data-name': clip.name },
    h('div', { class: 'ds-g3-sbm-row' },
        h('span', { class: 'ds-g3-sbm-label' }, clip.name),
        h('span', { class: 'ds-g3-sbm-dur' }, seconds(clip.durMs)),
        h('span', { class: 'ds-g3-sbm-by' }, (clip.builtin ? 'built in' : clip.authorName || 'member') + ' / ' + (ALLOW_LABELS[allowKind(clip)] || 'Everyone') + (clip.hidden ? ' / hidden by an admin' : '')),
        h('div', { class: 'ds-g3-sbm-acts' },
            button('pv', 'Preview', () => acts.soundboardPreview && acts.soundboardPreview(clip.key)),
            ...(sb.admin ? [button('hd', clip.hidden ? 'Show again' : 'Hide', () => acts.soundboardHide && acts.soundboardHide(clip.key, !clip.hidden))] : []))));

export function Game3SoundboardPane({ sb = null, acts = {}, onRender } = {}) {
  if (!sb || !sb.serverId) return [h('h2', { key: 'h' }, 'Soundboard'), h('p', { key: 'n', class: 'ds-g3-hint' }, 'open a server to manage its soundboard')];
  const mine = sb.clips.filter((c) => c.mine);
  const others = sb.clips.filter((c) => !c.mine);
  const progress = sb.progress;
  return [
    h('h2', { key: 'h' }, 'Soundboard'),
    h('p', { key: 'sub', class: 'ds-g3-hint' }, 'Clips play for everyone in your voice room, and on Discord when the room is bridged. Audio only, up to 15 s and 1 MB. You can keep 24 clips.'),
    h('h6', { key: 'up' }, 'Add a clip'),
    h('div', { key: 'upr', class: 'ds-g3-row2 ds-g3-sbm-up' },
        h('input', { class: 'ds-g3-fi', maxlength: '32', placeholder: 'name (the file name if empty)', value: ui.name, 'aria-label': 'new clip name', oninput: (e) => { ui.name = e.target.value; } }),
        allowSelect(ui.allow, (val) => { ui.allow = val === 'people' ? 'all' : val; onRender && onRender(); }, 'who may play the new clip'),
        h('label', { class: 'ds-g3-evb ds-g3-filebtn' + (progress ? ' ds-g3-evb-off' : '') }, progress ? 'Working' : 'Upload clip',
            h('input', { class: 'ds-g3-fileinput', type: 'file', accept: 'audio/*', disabled: !!progress, 'aria-label': 'choose an audio clip', onchange: (e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (!file || !acts.soundboardAdd) return;
                const opts = { name: ui.name, allow: ui.allow };
                ui.name = '';
                const done = acts.soundboardAdd(file, opts);
                onRender && onRender();
                if (done && done.then) done.then(() => onRender && onRender());
            } }))),
    progress ? h('div', { key: 'prog', class: 'ds-g3-hint ds-g3-sbm-prog', role: 'status' }, progress.name + ': ' + progress.stage) : null,
    h('h6', { key: 'mine' }, 'Your clips'),
    mine.length ? h('div', { key: 'ml', class: 'ds-g3-sbm-list' }, mine.map((c, i) => mineRow(c, i, mine, sb, acts, onRender))) : h('p', { key: 'm0', class: 'ds-g3-hint' }, 'none yet. Upload one above.'),
    mine.length > 1 ? h('p', { key: 'mh', class: 'ds-g3-hint' }, 'Drag a row, use Move up and Move down, or press Alt with the arrow keys to reorder.') : null,
    h('h6', { key: 'others' }, 'On this server'),
    others.length ? h('div', { key: 'ol', class: 'ds-g3-sbm-list' }, others.map((c) => otherRow(c, sb, acts))) : h('p', { key: 'o0', class: 'ds-g3-hint' }, 'nothing here'),
    sb.admin ? h('p', { key: 'ah', class: 'ds-g3-hint' }, 'As an admin you can hide any clip. A hidden clip cannot be played by anyone.') : null,
  ].filter(Boolean);
}
