import * as webjsx from '../../vendor/webjsx/index.js';

const h = webjsx.createElement;

export function Game3PollCard({ question = '', options = [], counts = [], total = 0, mine = -1, onVote, closed = '', limit = '', refusal = '', onClose, onLimit } = {}) {
    const open = !closed && !refusal;
    const action = (key, label, run) => run ? h('button', { key, type: 'button', class: 'ds-g3-evb ds-g3-evb-ghost', onclick: () => run() }, label) : null;
    return h('div', { class: 'ds-g3-pollcard' },
        h('div', { key: 'q', class: 'ds-g3-pollq' }, '📊 ' + question),
        ...options.map((o, i) => {
            const n = counts[i] || 0;
            const pct = total ? Math.round(n * 100 / total) : 0;
            const isMine = mine === i;
            return h('div', {
                key: 'o' + i, class: 'ds-g3-pollo' + (isMine ? ' mine' : ''), role: 'button', tabindex: '0', 'aria-disabled': open ? 'false' : 'true',
                onclick: () => open && onVote && onVote(i),
            },
                h('div', { class: 'ds-g3-pollf', style: 'width:' + pct + '%' }),
                h('span', {}, (isMine ? '✓ ' : '') + o),
                h('b', {}, n + ' · ' + pct + '%'));
        }),
        h('div', { key: 't', class: 'ds-g3-pollt' }, total + ' vote' + (total === 1 ? '' : 's') + ' · ' + (closed || refusal || 'press an answer to vote, again to take it back')),
        limit ? h('div', { key: 'l', class: 'ds-g3-pollt' }, limit) : null,
        h('div', { key: 's', class: 'ds-g3-pollt' }, 'Not a secret ballot: anyone can see who voted for what.'),
        onClose || onLimit ? h('div', { key: 'a', class: 'ds-g3-pollt' }, ...[action('limit', 'Who may vote…', onLimit), action('close', 'Close poll', onClose)].filter(Boolean)) : null);
}
