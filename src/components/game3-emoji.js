import * as webjsx from '../../vendor/webjsx/index.js';
import { EMOJI_NAMES, EMOJI } from '../game3-data.js';

const h = webjsx.createElement;
const NAMES = new Map(Object.entries(EMOJI_NAMES).map(([name, emoji]) => [emoji, name]));

export function Game3EmojiPicker({ key, extra = '', recent = [], query = '', onQuery, onPick, float = false } = {}) {
    const wanted = String(query || '').trim().toLowerCase().replace(/^:|:$/g, '').replace(/\s+/g, '_');
    const cell = (emoji) => h('span', { key: emoji, role: 'button', tabindex: '0', title: ':' + (NAMES.get(emoji) || 'emoji') + ':', 'aria-label': 'emoji ' + (NAMES.get(emoji) || '').replace(/_/g, ' '), onclick: (e) => onPick && onPick(emoji, e) }, emoji);
    const section = (id, title, list) => [h('div', { key: id + '-h', class: 'ds-g3-eh' }, title), h('div', { key: id, class: 'ds-g3-egrid', 'data-section': id }, list.map(cell))];
    const found = wanted ? EMOJI.filter((e) => (NAMES.get(e) || '').includes(wanted)) : EMOJI;
    const used = wanted ? [] : recent.filter((e) => NAMES.has(e));
    return h('div', { key, class: ('ds-g3-epick ' + extra).trim(), 'data-ds-float': float ? '1' : null },
        h('input', { key: 'q', type: 'text', class: 'ds-g3-eq', placeholder: 'Search emoji', 'aria-label': 'Search emoji', value: query || '',
            oninput: (e) => onQuery && onQuery(e.currentTarget.value),
            onkeydown: (e) => { if (e.key === 'Enter' && found.length) { e.preventDefault(); if (onPick) onPick(found[0], e); } } }),
        h('div', { key: 'list', class: 'ds-g3-elist' },
            used.length ? section('recent', 'Recently used', used) : [],
            found.length ? section(wanted ? 'found' : 'all', wanted ? 'Results' : 'All emoji', found) : h('div', { key: 'none', class: 'ds-g3-eh' }, 'No emoji match “' + query + '”')));
}
