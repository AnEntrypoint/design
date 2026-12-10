import * as webjsx from '../../vendor/webjsx/index.js';
import { groupOf } from '../modules/index.js';
import { Game3VoiceView } from '../components/game3-voice.js';
import { openProfileFor } from './profile-open.js';
import { withGuests, voiceChannelOf } from './voice-guests.js';

const h = webjsx.createElement;

export function createVoiceView(app, { rail }) {
    const { root, get, A, initial, formatTime, st } = app;
    const render = () => app.render();
    const { railOrder } = rail;

    const voiceView = (s) => {
        const participants = s.voiceParticipants || [];
        const textChannel = railOrder(s).find(c => groupOf(c) === 'text');
        const joined = !!s.voiceConnected || participants.length > 0;
        return h('div', { class: 'vx-view' },
            Game3VoiceView({
                joined,
                activated: !!s.voiceActivated,
                connecting: !joined && !!s.voiceConnectionState && !['connected', 'disconnected'].includes(s.voiceConnectionState),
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
                textName: textChannel ? textChannel.name : 'general',
                onText: () => { if (textChannel && A.switchChannel) A.switchChannel(textChannel); },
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
                voiceName: (joined && s.voiceChannelName) || (s.currentChannel && s.currentChannel.name) || '',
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
    };

    return { voiceView };
}
