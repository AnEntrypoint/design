import { registerModule } from '../registry.js';
import { Game3SoundboardPane } from '../../components/game3-soundboard.js';

registerModule({
    id: 'settings-soundboard', kind: 'settingsPane',
    settingsPane: {
        id: 'soundboard', label: 'Soundboard', group: 'Server', order: 25,
        when: (s) => !!(s.soundboardManage && s.soundboardManage.serverId),
        mount: ({ soundboard, acts, onRender, soundHistory, soundWait }) => Game3SoundboardPane({ sb: soundboard, history: soundHistory, wait: soundWait, acts, onRender }),
    },
});
