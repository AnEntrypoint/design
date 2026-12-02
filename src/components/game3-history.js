import * as webjsx from '../../vendor/webjsx/index.js';

const h = webjsx.createElement;
const SHIMMER_ROWS = 6;
const LOOKAHEAD = '240px 0px 0px 0px';

export function Game3HistoryShimmer({ key } = {}) {
    return h('div', { key, class: 'ds-g3-shimmer', role: 'status', 'aria-label': 'loading messages' },
        Array.from({ length: SHIMMER_ROWS }, (_, i) => h('div', { key: 'sh' + i, class: 'ds-g3-shimmer-row', 'aria-hidden': 'true' }, h('i', {}), h('span', {}, h('b', {}), h('em', {})))));
}

export function Game3OlderSentinel({ loading = false, onLoad, key } = {}) {
    return h('div', { key, class: 'ds-g3-older', ref: (el) => {
        if (!el || el._watch || loading || typeof IntersectionObserver !== 'function') return;
        el._watch = new IntersectionObserver((entries) => { if (el.isConnected && entries.some((e) => e.isIntersecting)) { el._watch.disconnect(); onLoad && onLoad(); } }, { root: el.closest('.chat-thread'), rootMargin: LOOKAHEAD });
        requestAnimationFrame(() => el.isConnected && el._watch.observe(el));
    } },
        loading ? h('span', { role: 'status' }, 'Loading older messages\u2026') : h('button', { type: 'button', class: 'ds-g3-older-btn', onclick: () => onLoad && onLoad() }, 'Load older messages'));
}
