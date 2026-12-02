import * as webjsx from '../../vendor/webjsx/index.js';
import { ignoreFailure } from '../best-effort.js';

const h = webjsx.createElement;

const INLINE_SOURCE = "(`[^`\\n]+`|\\*\\*.+?\\*\\*|__.+?__|\\*.+?\\*|(?<=^|\\s)_.+?_(?=\\s|$)|~~.+?~~|\\|\\|.+?\\|\\||https?:\\/\\/[^\\s<]+|(?<=^|\\s)@[\\w.\\-']+)";
const PLAIN_INLINE = new RegExp(INLINE_SOURCE, 'g');
const escapeRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const inlineFor = (mentions) => {
    if (!mentions || !mentions.length) return PLAIN_INLINE;
    const names = [...new Set(mentions)].sort((a, b) => b.length - a.length).map(escapeRe).join('|');
    return new RegExp('((?<=^|[\\s([{"\'*_~|>])(?:' + names + ')(?![\\p{L}\\p{N}_])(?![-.][\\p{L}\\p{N}_]))|' + INLINE_SOURCE, 'gu');
};

const copyBlock = (e) => {
    const el = e.currentTarget;
    if (navigator.clipboard) navigator.clipboard.writeText(el.innerText).catch(ignoreFailure);
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 900);
};

function token(t, key, re) {
    const inline = (text, k) => scan(text, k, re);
    if (t[0] === '`') return h('code', { key }, t.slice(1, -1));
    if (t.startsWith('**')) return h('b', { key }, ...inline(t.slice(2, -2), key));
    if (t.startsWith('__')) return h('u', { key }, ...inline(t.slice(2, -2), key));
    if (t[0] === '*' || t[0] === '_') return h('i', { key }, ...inline(t.slice(1, -1), key));
    if (t.startsWith('~~')) return h('s', { key }, ...inline(t.slice(2, -2), key));
    if (t.startsWith('||')) return h('span', { key, class: 'ds-g3-spoil', role: 'button', tabindex: '0', onclick: (e) => e.currentTarget.classList.add('shown') }, ...inline(t.slice(2, -2), key));
    if (t.startsWith('http')) return h('a', { key, href: t, target: '_blank', rel: 'noopener noreferrer' }, t);
    return h('span', { key, class: 'ds-g3-mention', role: 'button', tabindex: '0' }, t);
}

function scan(text, key, re) {
    const out = [];
    let last = 0;
    let i = 0;
    for (const m of text.matchAll(re)) {
        if (m.index > last) out.push(text.slice(last, m.index));
        out.push(token(m[0], key + '.' + i++, re));
        last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

function line(l, key, re) {
    const inline = (text, k) => scan(text, k, re);
    if (l.startsWith('> ')) return h('div', { key, class: 'ds-g3-quote' }, ...inline(l.slice(2), key));
    if (l.startsWith('### ')) return h('h3', { key }, ...inline(l.slice(4), key));
    if (l.startsWith('## ')) return h('h2', { key }, ...inline(l.slice(3), key));
    if (l.startsWith('# ')) return h('h1', { key }, ...inline(l.slice(2), key));
    if (/^[-*] /.test(l)) return h('div', { key, class: 'ds-g3-li' }, '\u2022 ', ...inline(l.slice(2), key));
    return inline(l, key);
}

export function renderMarkdown(raw, { mentions = [] } = {}) {
    const re = inlineFor(mentions);
    const parts = String(raw || '').split(/```([\s\S]+?)```[ \t]*\n?/g);
    const out = [];
    parts.forEach((part, pi) => {
        if (pi % 2 === 1) {
            out.push(h('pre', { key: 'cb' + pi, class: 'ds-g3-cb', title: 'click to copy', onclick: copyBlock }, part.replace(/^\n/, '')));
            return;
        }
        part.split('\n').forEach((l, li) => {
            if (li > 0) out.push('\n');
            const node = line(l, 'l' + pi + '-' + li, re);
            if (Array.isArray(node)) out.push(...node); else out.push(node);
        });
    });
    return out;
}
