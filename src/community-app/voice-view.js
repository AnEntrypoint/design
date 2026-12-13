import * as webjsx from '../../vendor/webjsx/index.js';
import { Game3VoiceView } from '../components/game3-voice.js';
import { openProfileFor } from './profile-open.js';
import { withGuests, voiceChannelOf } from './voice-guests.js';

const h = webjsx.createElement;

export function createVoiceView(app) {
    const { root, get, A, initial, formatTime, st } = app;
    const render = () => app.render();

    // The chat of a voice channel is that channel's messages, so the same chat view draws it. Open beside the room
    // where there is width for both; on a narrow screen it opens under the tiles when asked for.
    const chatIsOpen = () => st.voiceChatOpen ?? window.innerWidth >= 900;
    const newSince = (s, id, open) => {
        const seen = (st.voiceChatSeen = st.voiceChatSeen || {});
        const messages = s.messages || [];
        const latest = messages.reduce((at, m) => Math.max(at, m.timestamp || 0), 0);
        if (open || !(id in seen)) { seen[id] = latest || seen[id] || Date.now(); return 0; }
        return messages.filter((m) => m.type !== 'system' && String(m.userId) !== String(s.userId) && m.timestamp > seen[id]).length;
    };

    const voiceView = (s, chatView) => {
        const here = s.currentChannel || {};
        // Reading a room's chat does not join it, so another room's call may be running meanwhile.
        const elsewhere = !!s.voiceChannelName && !!here.name && s.voiceChannelName !== here.name;
        const participants = elsewhere ? [] : s.voiceParticipants || [];
        const joined = !elsewhere && (!!s.voiceConnected || participants.length > 0);
        const open = chatIsOpen();
        const view = h('div', { key: 'vroom', class: 'vx-view' },
            Game3VoiceView({
                joined,
                activated: !!s.voiceActivated,
                connecting: !joined && !elsewhere && !!s.voiceConnectionState && !['connected', 'disconnected'].includes(s.voiceConnectionState),
                onJoin: () => A.switchChannel && A.switchChannel(s.currentChannel),
                participants: withGuests(participants.map((p, i) => ({ key: p.key, id: p.identity || p.id || String(i), name: p.name || p.identity || 'user', speaking: !!p.speaking, muted: !!p.muted, videoKey: p.videoKey || null, screen: !!p.screen, isLocal: !!p.isLocal, pubkey: p.pubkey || null, volume: p.volume, localMuted: !!p.localMuted, link: p.link || null })), s, voiceChannelOf(s)),
                peerOpen: st.peerFor,
                onPeerToggle: A.voicePeerVolume ? (id) => { st.peerFor = st.peerFor === id ? null : id; render(); } : null,
                onPeerVolume: (pk, v) => A.voicePeerVolume(pk, v),
                onPeerMute: (pk, on) => A.voicePeerMute(pk, on),
                onOpenProfile: (p) => openProfileFor(app, s, p.isLocal ? s.userId : p.id, p.name),
                onUserMenu: app.userMenu ? (p, x, y) => app.userMenu({ id: p.via === 'discord' ? '' : String(p.isLocal ? s.userId : p.pubkey || p.id), name: p.name || p.id, guest: p.via === 'discord', videoKey: p.videoKey || null, source: 'voice' }, x, y) : null,
                micMuted: !!s.micMuted,
                camera: !!s.cameraOn,
                onCamera: () => A.toggleCamera && A.toggleCamera(),
                sharing: !!s.screenShareOn,
                canShare: s.screenShareSupported !== false,
                onScreen: A.shareScreenToggle ? () => A.shareScreenToggle() : null,
                chatOpen: open,
                chatNew: chatView ? newSince(s, here.id, open) : 0,
                onChat: chatView ? () => { st.voiceChatOpen = !open; render(); } : null,
                onMic: () => A.toggleMic && A.toggleMic(),
                onLeave: () => A.leaveVoice && A.leaveVoice(),
                pttHold: !!s.voicePttHold,
                pttLive: !!s.isSpeaking,
                onPttStart: A.pttStart ? () => A.pttStart() : null,
                onPttStop: A.pttStop ? () => A.pttStop() : null,
                onSettings: A.openVoiceSettings ? () => A.openVoiceSettings() : null,
                mirrorLocal: !!s.mirrorLocalVideo,
                pinned: st.pinnedVideo || null,
                onPin: (key) => { st.pinnedVideo = st.pinnedVideo === key ? null : key; render(); },
                onFullscreen: A.videoFullscreen ? (el) => A.videoFullscreen(el) : null,
                sounds: s.soundboard || [],
                voiceName: (joined && s.voiceChannelName) || here.name || '',
                soundToast: s.soundPlay || null,
                radioOn: !!s.voiceRadioOn, radioName: s.voiceRadioName || '',
                onRadio: A.toggleRadio && s.radioManage && s.radioManage.canAdmin ? () => {
                    const station = s.radioManage.channels.find((c) => c.channel === s.voiceChannelName);
                    if (s.voiceRadioOn || (station && station.url) || !A.openGamePrefs) { A.toggleRadio(); return; }
                    if (A.setGamePrefTab) A.setGamePrefTab('radio');
                    A.openGamePrefs();
                } : null,
                soundWait: s.soundWait || null,
                notice: s.voiceNotice || '',
                onSound: (id) => { if (A.playSound) A.playSound(id); render(); },
            }),
        );
        return h('div', { class: 'ds-g3-voiceroom' }, view,
            chatView && open ? h('section', { key: 'vside', class: 'ds-g3-vside', 'aria-label': 'chat of ' + (here.name || 'this voice channel') }, chatView(s)) : null);
    };

    // A message asked for by a link, the inbox or a search lives in this room's chat, so the chat opens to show it.
    const showChat = () => { if ((get().currentChannel || {}).type === 'voice' && !chatIsOpen()) { st.voiceChatOpen = true; render(); } };

    return { voiceView, showChat };
}
