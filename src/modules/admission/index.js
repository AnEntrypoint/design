import * as webjsx from '../../../vendor/webjsx/index.js';
import { registerModule } from '../registry.js';

const h = webjsx.createElement;

registerModule({
    id: 'admission', kind: 'channelBar',
    channelBar: {
        id: 'admission', order: 21,
        mount: ({ s, A }) => {
            const count = s.homeMode ? 0 : s.admissionsWaiting || 0;
            if (!count) return [];
            return [h('div', { key: 'admissions', class: 'ds-g3-termbar', role: 'group', 'aria-label': 'people waiting' },
                h('span', { class: 'ds-g3-badge', 'data-admissions': String(count) }, String(count)),
                h('span', { class: 'ds-g3-termwho' }, count === 1 ? 'person is waiting to be let in' : 'people are waiting to be let in'),
                h('span', { class: 'ds-g3-termacts' }, h('button', { type: 'button', class: 'ds-g3-evb ds-g3-evb-ghost', onclick: () => A.openAdmissions() }, 'See who is waiting')))];
        },
    },
});
