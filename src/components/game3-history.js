import * as webjsx from '../../vendor/webjsx/index.js';

const h = webjsx.createElement;
const SHIMMER_ROWS = 6;

export function Game3HistoryShimmer({ key } = {}) {
    return h('div', { key, class: 'ds-g3-shimmer', role: 'status', 'aria-label': 'loading messages' },
        Array.from({ length: SHIMMER_ROWS }, (_, i) => h('div', { key: 'sh' + i, class: 'ds-g3-shimmer-row', 'aria-hidden': 'true' }, h('i', {}), h('span', {}, h('b', {}), h('em', {})))));
}

export function Game3OlderSentinel({ loading = false, onLoad, key } = {}) {
    return h('div', { key, class: 'ds-g3-older' },
        loading ? h('span', { key: 'busy', role: 'status' }, 'Loading older messages\u2026') : h('button', { key: 'load', type: 'button', class: 'ds-g3-older-btn', onclick: () => onLoad && onLoad() }, 'Load older messages'));
}
