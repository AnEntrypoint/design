import * as webjsx from '../../vendor/webjsx/index.js';

const h = webjsx.createElement;

export function Game3SearchBar({ count = 0, query = '', loading = false, scope = '', onClear, key } = {}) {
    return h('div', { key, class: 'ds-g3-sres', role: 'status' },
        h('span', {}, count + ' result' + (count === 1 ? '' : 's') + ' for “' + query + '”' + (scope ? ' ' + scope : '') + (loading ? ' · searching…' : '')),
        h('span', { class: 'ds-g3-sres-clear', role: 'button', tabindex: '0', onclick: () => onClear && onClear() }, '✕ clear'));
}

export function Game3SearchResult({ key, channel = '', who = '', time = '', text = '', file = '', onOpen } = {}) {
    return h('button', { key, type: 'button', class: 'ds-g3-sr', onclick: () => onOpen && onOpen() },
        h('span', { class: 'ds-g3-sr-h' }, h('b', {}, who), h('span', { class: 'ds-g3-sr-ch' }, '#' + channel), h('time', {}, time)),
        text ? h('span', { class: 'ds-g3-sr-t' }, text) : null,
        file ? h('span', { class: 'ds-g3-sr-f' }, 'File: ' + file) : null);
}

export function Game3SearchEmpty({ key, loading = false } = {}) {
    return h('div', { key, class: 'ds-g3-sr-none' }, loading ? 'Searching every channel…' : 'No messages match. Try from:name or has:file.');
}
