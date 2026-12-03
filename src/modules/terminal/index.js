import { registerModule } from '../registry.js';
import { TerminalBar, TerminalPanel } from './views.js';

const state = (s) => s.terminal || { shares: [], viewer: null };

registerModule({
    id: 'terminal-bar', kind: 'channelBar',
    channelBar: {
        id: 'terminal-bar', order: 10,
        mount: ({ s, A }) => (s.homeMode ? [] : state(s).shares.map((share) => TerminalBar({
            share, onWatch: () => A.terminalWatch(share.session), onAccess: () => A.terminalAccess(share.session), onEnd: () => A.terminalEnd(share.session), onAnswer: (ask, what) => A.terminalAnswer(share.session, ask.subject, ask.id, what),
        }))),
    },
});

registerModule({
    id: 'terminal-viewer', kind: 'popover',
    popover: {
        id: 'terminal-viewer',
        mount: ({ s, A }) => {
            const viewer = state(s).viewer;
            return viewer ? TerminalPanel({ viewer, onLeave: () => A.terminalLeave(), onRemove: (pubkey) => A.terminalRemove(viewer.session, pubkey), onAsk: () => A.terminalAsk(viewer.session), onReadOnly: (pubkey) => A.terminalReadOnly(viewer.session, pubkey) }) : null;
        },
    },
});
