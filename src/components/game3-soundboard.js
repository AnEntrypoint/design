import * as webjsx from '../../vendor/webjsx/index.js';
const h = webjsx.createElement;

const ALLOW_LABELS = { all: 'Everyone', mods: 'Moderators and up', admins: 'Admins only', people: 'Specific people' };
const ui = { confirm: null, drag: null, people: null, name: '', allow: 'all' };
const FOCUS_DELAY_MS = 150;

const allowKind = (clip) => (Array.isArray(clip.allow) ? 'people' : clip.allow);
const seconds = (ms) => (ms / 1000).toFixed(1) + ' s';
const pct = (v) => Math.round((v == null ? 1 : v) * 100);
const focusLater = (selector) => setTimeout(() => { const el = document.querySelector(selector); if (el) el.focus(); }, FOCUS_DELAY_MS);
const button = (key, label, onclick, extra = '', aria = label) => h('div', { key, class: 'ds-g3-evb ds-g3-evb-ghost ds-g3-sbm-btn' + extra, role: 'button', tabindex: '0', 'aria-label': aria, onclick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onclick(e); } } }, label);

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
    return h('div', { key: clip.key, class: 'ds-g3-sbm-item', role: 'listitem', 'data-name': clip.name },
        h('div', {
            class: 'ds-g3-sbm-row', draggable: 'true', 'data-clip': clip.key,
            ondragstart: (e) => { ui.drag = clip.key; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', clip.key); } },
            ondragover: (e) => { e.preventDefault(); },
            ondrop: (e) => { e.preventDefault(); const from = ui.drag; ui.drag = null; if (from) reorderTo(mine, from, clip.key, acts); },
            onkeydown: (e) => { if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); acts.soundboardMove && acts.soundboardMove(clip.key, e.key === 'ArrowUp' ? -1 : 1); } },
        },
        h('input', { class: 'ds-g3-fi ds-g3-sbm-name', maxlength: '32', value: clip.name, 'aria-label': 'clip name, position ' + (i + 1) + ' of ' + mine.length + ', Alt and arrow keys reorder', onchange: (e) => acts.soundboardRename && acts.soundboardRename(clip.key, e.target.value) }),
        h('span', { class: 'ds-g3-sbm-dur' }, seconds(clip.durMs)),
        allowSelect(kind, (val) => {
            if (val === 'people') { ui.people = clip.key; onRender && onRender(); return; }
            ui.people = null;
            acts.soundboardAllow && acts.soundboardAllow(clip.key, val);
        }, 'who may play ' + clip.name),
        h('input', { class: 'ds-g3-range ds-g3-sbm-vol', type: 'range', min: '5', max: '100', value: String(pct(clip.volume)), 'aria-label': 'volume of ' + clip.name + ', ' + pct(clip.volume) + ' percent', onchange: (e) => acts.soundboardVolume && acts.soundboardVolume(clip.key, Number(e.target.value) / 100) }),
        h('div', { class: 'ds-g3-sbm-acts' },
            button('pv', 'Preview', () => acts.soundboardPreview && acts.soundboardPreview(clip.key), '', 'preview ' + clip.name),
            button('up', 'Move up', () => acts.soundboardMove && acts.soundboardMove(clip.key, -1), i === 0 ? ' ds-g3-evb-off' : '', 'move ' + clip.name + ' up'),
            button('dn', 'Move down', () => acts.soundboardMove && acts.soundboardMove(clip.key, 1), i === mine.length - 1 ? ' ds-g3-evb-off' : '', 'move ' + clip.name + ' down'),
            button('rm', ui.confirm === clip.key ? 'Press again to remove' : 'Remove', () => {
                if (ui.confirm === clip.key) { ui.confirm = null; acts.soundboardRemove && acts.soundboardRemove(clip.key); focusLater('#ds-g3-sbm-mine'); } else { ui.confirm = clip.key; onRender && onRender(); }
            }, ui.confirm === clip.key ? ' ds-g3-evb-armed' : '', ui.confirm === clip.key ? 'confirm removing ' + clip.name : 'remove ' + clip.name))),
        kind === 'people' ? peopleList(clip, sb.members || [], acts) : null);
};

const otherRow = (clip, sb, acts) => h('div', { key: clip.key, class: 'ds-g3-sbm-item' + (clip.hidden ? ' ds-g3-sbm-hidden' : ''), role: 'listitem', 'data-name': clip.name },
    h('div', { class: 'ds-g3-sbm-row' },
        h('span', { class: 'ds-g3-sbm-label' }, clip.name),
        h('span', { class: 'ds-g3-sbm-dur' }, seconds(clip.durMs)),
        h('span', { class: 'ds-g3-sbm-by' }, (clip.builtin ? 'built in' : clip.authorName || 'member') + ' / ' + (ALLOW_LABELS[allowKind(clip)] || 'Everyone') + (clip.hidden ? ' / hidden by an admin' : '')),
        h('div', { class: 'ds-g3-sbm-acts' },
            button('pv', 'Preview', () => acts.soundboardPreview && acts.soundboardPreview(clip.key), '', 'preview ' + clip.name),
            ...(sb.admin ? [button('hd', clip.hidden ? 'Show again' : 'Hide', () => acts.soundboardHide && acts.soundboardHide(clip.key, !clip.hidden), '', (clip.hidden ? 'show again ' : 'hide ') + clip.name)] : []))));

const historyRow = (row, acts) => h('li', { key: row.id, class: 'ds-g3-sbm-hrow' + (row.ok ? '' : ' ds-g3-sbm-refused'), 'data-who': row.byName },
    h('span', { class: 'ds-g3-sbm-hwho' }, row.byName + (row.ok ? ' played ' : ' tried ') + row.name + (row.ok ? '' : ' (refused: ' + row.reason + ')')),
    h('span', { class: 'ds-g3-sbm-dur' }, new Date(row.at).toLocaleTimeString()),
    ...(row.canMute ? [button('mu', row.muted ? 'Allow sounds' : 'Mute sounds', () => acts.muteSoundsOf && acts.muteSoundsOf(row.by, !row.muted), '', (row.muted ? 'allow sounds from ' : 'mute sounds from ') + row.byName)] : []));

const reportBlock = (report) => {
  if (!report) return null;
  const bad = !!report.error || report.skipped.length > 0;
  const text = report.error ? 'Import failed: ' + report.error : 'Imported ' + report.added + ' clip' + (report.added === 1 ? '' : 's') + (report.skipped.length ? '. Skipped ' + report.skipped.length + ': ' + report.skipped.map((s) => s.name + ' (' + s.reason + ')').join('; ') : '.');
  return h('div', { key: 'rep', class: 'ds-g3-sbm-report' + (bad ? ' ds-g3-bad' : ''), role: bad ? 'alert' : 'status' }, text);
};

export function Game3SoundboardPane({ sb = null, history = [], wait = null, acts = {}, onRender } = {}) {
  if (!sb || !sb.serverId) return [h('h2', { key: 'h' }, 'Soundboard'), h('p', { key: 'n', class: 'ds-g3-hint' }, 'open a server to manage its soundboard')];
  const mine = sb.clips.filter((c) => c.mine);
  const others = sb.clips.filter((c) => !c.mine);
  const progress = sb.progress;
  const loading = sb.status === 'loading';
  return [
    h('h2', { key: 'h' }, 'Soundboard'),
    h('p', { key: 'sub', class: 'ds-g3-hint' }, 'Clips play for everyone in your voice room, and on Discord when the room is bridged. Audio only, up to 15 s and 1 MB, 24 clips each. Each person can play one sound every 2.5 s and the room allows 6 per 10 s. Keys 1 to 9 play the first nine sounds while you are in voice.'),
    loading ? h('div', { key: 'load', class: 'ds-g3-hint', role: 'status', 'aria-busy': 'true' }, 'Loading this server\'s board') : null,
    wait ? h('div', { key: 'wait', class: 'ds-g3-hint', role: 'status' }, (wait.reason === 'busy' ? 'The room is busy, next sound in ' : 'Sound cooldown, ready in ') + wait.sec + ' s') : null,
    h('h6', { key: 'listen' }, 'Your listening'),
    h('div', { key: 'hear', class: 'ds-g3-tgl' + (sb.hearOthers ? ' on' : ''), role: 'switch', tabindex: '0', 'aria-checked': sb.hearOthers ? 'true' : 'false', 'aria-label': 'hear other people\'s clips', onclick: () => acts.setGamePref && acts.setGamePref('sbsounds', !sb.hearOthers), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acts.setGamePref && acts.setGamePref('sbsounds', !sb.hearOthers); } } },
        h('div', null, h('div', { class: 'ds-g3-tgl-label' }, 'Hear other people\'s clips'), h('div', { class: 'ds-g3-tgl-sub' }, 'off silences the player for the length of their clip, voice included')),
        h('div', { class: 'ds-g3-sw2', 'aria-hidden': 'true' })),
    h('div', { key: 'lv', class: 'ds-g3-gradrow' },
        h('span', { class: 'ds-g3-hint' }, 'clip volume for you'),
        h('input', { class: 'ds-g3-range ds-g3-sbm-listen', type: 'range', min: '0', max: '100', value: String(pct(sb.listenVolume)), 'aria-label': 'volume of other people\'s clips for you, ' + pct(sb.listenVolume) + ' percent', onchange: (e) => acts.soundboardListenVolume && acts.soundboardListenVolume(Number(e.target.value) / 100) }),
        h('span', { class: 'ds-g3-hint' }, pct(sb.listenVolume) + '%')),
    h('h6', { key: 'up' }, 'Add a clip'),
    h('div', { key: 'upr', class: 'ds-g3-row2 ds-g3-sbm-up' },
        h('input', { class: 'ds-g3-fi', maxlength: '32', placeholder: 'name (the file name if empty)', value: ui.name, 'aria-label': 'new clip name', oninput: (e) => { ui.name = e.target.value; } }),
        allowSelect(ui.allow, (val) => { ui.allow = val === 'people' ? 'all' : val; onRender && onRender(); }, 'who may play the new clip'),
        h('label', { class: 'ds-g3-evb ds-g3-filebtn' + (progress ? ' ds-g3-evb-off' : '') }, progress ? 'Working' : 'Upload clip',
            h('input', { class: 'ds-g3-fileinput', type: 'file', accept: 'audio/*', disabled: !!progress, 'aria-label': 'upload an audio clip', onchange: (e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (!file || !acts.soundboardAdd) return;
                const opts = { name: ui.name, allow: ui.allow };
                ui.name = '';
                const done = acts.soundboardAdd(file, opts);
                onRender && onRender();
                if (done && done.then) done.then(() => { onRender && onRender(); focusLater('#ds-g3-sbm-mine-list .ds-g3-sbm-item:last-child .ds-g3-sbm-name'); });
            } }))),
    progress ? h('div', { key: 'prog', class: 'ds-g3-hint ds-g3-sbm-prog', role: 'status' }, progress.name + ': ' + progress.stage) : null,
    h('h6', { key: 'mine', id: 'ds-g3-sbm-mine', tabindex: '-1' }, 'Your clips'),
    mine.length ? h('div', { key: 'ml', id: 'ds-g3-sbm-mine-list', class: 'ds-g3-sbm-list', role: 'list', 'aria-label': 'your clips' }, mine.map((c, i) => mineRow(c, i, mine, sb, acts, onRender))) : h('p', { key: 'm0', class: 'ds-g3-hint' }, loading ? 'loading' : 'none yet. Upload one above or import a board file.'),
    mine.length > 1 ? h('p', { key: 'mh', class: 'ds-g3-hint' }, 'Drag a row, use Move up and Move down, or press Alt with the arrow keys to reorder.') : null,
    mine.length ? h('p', { key: 'rmh', class: 'ds-g3-hint' }, 'Removing a clip takes it off the soundboard and asks the storage host (Blossom) to delete the file. A host that refuses keeps it, and you are told; a file another clip also uses is left alone. A host that accepts the delete may still serve a cached copy for a while.') : null,
    h('div', { key: 'iox', class: 'ds-g3-row2' },
        button('ex', 'Export my clips', () => acts.soundboardExport && acts.soundboardExport(), mine.length ? '' : ' ds-g3-evb-off', 'export my clips to a file'),
        h('label', { class: 'ds-g3-evb ds-g3-filebtn' }, 'Import clips',
            h('input', { class: 'ds-g3-fileinput', type: 'file', accept: 'application/json,.json', 'aria-label': 'import clips from a file', onchange: (e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (!file || !acts.soundboardImport) return;
                const done = acts.soundboardImport(file);
                onRender && onRender();
                if (done && done.then) done.then(() => onRender && onRender());
            } }))),
    reportBlock(sb.report),
    h('h6', { key: 'others' }, 'On this server'),
    others.length ? h('div', { key: 'ol', class: 'ds-g3-sbm-list', role: 'list', 'aria-label': 'clips on this server' }, others.map((c) => otherRow(c, sb, acts))) : h('p', { key: 'o0', class: 'ds-g3-hint' }, loading ? 'loading' : 'nothing here'),
    sb.admin ? h('p', { key: 'ah', class: 'ds-g3-hint' }, 'As an admin you can hide any clip. A hidden clip cannot be played by anyone.') : null,
    h('h6', { key: 'hist' }, 'Recent plays'),
    history.length ? h('ul', { key: 'hl', class: 'ds-g3-sbm-hist', 'aria-label': 'recent plays in the room you are in' }, history.map((r) => historyRow(r, acts))) : h('p', { key: 'h0', class: 'ds-g3-hint' }, 'nothing played since you joined this room'),
    history.some((r) => r.canMute) ? h('p', { key: 'hm', class: 'ds-g3-hint' }, 'Moderators can mute a member\'s sounds. Their plays are then refused for everyone and logged here.') : null,
  ].filter(Boolean);
}
