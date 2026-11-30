import { registerModule } from '../registry.js';
import { Game3RadioPane } from '../../components/game3-radio.js';

registerModule({
    id: 'settings-radio', kind: 'settingsPane',
    settingsPane: {
        id: 'radio', label: 'Radio', group: 'Server', order: 26,
        when: (s) => !!(s.radioManage && s.radioManage.serverId && s.radioManage.canAdmin),
        mount: ({ radio, acts }) => Game3RadioPane({ radio, acts }),
    },
});
