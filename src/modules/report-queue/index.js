import * as webjsx from '../../../vendor/webjsx/index.js';
import { registerModule } from '../registry.js';

const h = webjsx.createElement;

registerModule({
    id: 'report-queue', kind: 'channelBar',
    channelBar: {
        id: 'report-queue', order: 20,
        mount: ({ s, A }) => {
            const count = s.homeMode ? 0 : s.reportsWaiting || 0;
            if (!count) return [];
            return [h('div', { key: 'reports', class: 'ds-g3-termbar', role: 'group', 'aria-label': 'reports waiting' },
                h('span', { class: 'ds-g3-badge', 'data-reports': String(count) }, String(count)),
                h('span', { class: 'ds-g3-termwho' }, count === 1 ? 'report is waiting for staff' : 'reports are waiting for staff'),
                h('span', { class: 'ds-g3-termacts' }, h('button', { type: 'button', class: 'ds-g3-evb ds-g3-evb-ghost', onclick: () => A.openReportQueue() }, 'Open report queue')))];
        },
    },
});
