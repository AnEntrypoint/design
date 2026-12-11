import * as webjsx from '../../vendor/webjsx/index.js';
import { Icon } from './shell.js';
import { game3AvatarBg, game3AvInitial, game3Hue } from './game3-hue.js';
import { menuTrigger } from './menu-trigger.js';
import { Game3LinkBars, Game3PeerButton, Game3PeerControls } from './game3-voice-peer.js';

const h = webjsx.createElement;

const micHint = (muted, activated) => {
    if (!muted) return 'Your mic is open';
    if (activated) return 'Voice activation is on, just talk';
    const touch = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches;
    return touch ? 'You are muted. Hold the talk button, or tap the mic to stay open' : 'You are muted. Hold Space or the talk button, or press the mic to stay open';
};

const chatButton = (tag, open, fresh, onChat) => !onChat ? null : h(tag, { key: 'chat', type: 'button', class: 'ds-g3-vchat' + (open ? ' lit' : ''), 'aria-pressed': open ? 'true' : 'false', 'aria-label': (open ? 'hide the chat' : 'show the chat') + (fresh ? ', ' + fresh + ' new' : ''), onclick: onChat },
    '💬 Chat' + (fresh ? ' (' + (fresh > 99 ? '99+' : fresh) + ')' : ''));

export function Game3VoiceView({ activated = false, joined = true, connecting = false, onJoin, peerOpen = null, onPeerToggle, onPeerVolume, onPeerMute, participants = [], micMuted = false, camera = false, sharing = false, canShare = true, onScreen = null, chatOpen = false, chatNew = 0, onChat, onMic, onCamera, onSettings, mirrorLocal = false, pinned = null, onPin, onFullscreen, onOpenProfile, onUserMenu = null, pttHold = false, pttLive = false, onPttStart, onPttStop, onLeave, sounds = [], onSound, soundWait = null, soundToast = null, voiceName = '', radioOn = false, radioName = '', onRadio, notice = '' } = {}) {
    const tiles = participants.map((p, i) => {
        const initial = String(p.name || '?').trim().slice(0, 1).toUpperCase();
        const guest = p.via === 'discord';
        const open = onOpenProfile && !guest;
        const adjustable = !guest && !p.isLocal && !!p.pubkey && !!onPeerToggle;
        const adjusting = adjustable && peerOpen === 'tile:' + p.pubkey;
        return h('div', {
            key: p.id || ('p' + i),
            class: 'ds-g3-vtile' + (p.screen && p.videoKey ? ' screen' : '') + (p.speaking ? ' talk' : '') + (guest ? ' via-discord' : '') + (p.videoKey && p.isLocal && mirrorLocal ? ' mirror' : '') + (p.videoKey && pinned === p.videoKey ? ' pinned' : ''),
            role: open ? 'button' : (guest ? 'group' : null),
            tabindex: open || onUserMenu ? '0' : null,
            ...menuTrigger(onUserMenu ? (x, y) => onUserMenu(p, x, y) : null),
            'aria-label': guest ? (p.name || 'Discord user') + ', in Discord' + (p.deafened ? ', deafened' : p.muted ? ', muted' : '') + (p.speaking ? ', speaking' : '') : null,
            'data-via': guest ? 'discord' : null,
            onclick: open ? () => onOpenProfile(p) : null,
            style: '--ds-g3-tile-color:oklch(.38 .1 ' + game3Hue(p.name) + ')',
        },
            p.videoKey ? h('video', { class: 'ds-g3-vvideo', 'data-video-peer': p.videoKey, autoplay: true, playsinline: true, muted: !!p.isLocal }) : (guest && p.avatar ? h('img', { class: 'ds-g3-vav ds-g3-vav-img', src: p.avatar, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : h('div', { class: 'ds-g3-vav', style: 'background:' + game3AvatarBg(p.name, p.id) }, game3AvInitial(initial, p.id))),
            h('span', { class: 'ds-g3-vnm' }, (p.name || p.id) + (p.screen && p.videoKey ? ' · screen' : '')),
            p.videoKey && onPin ? h('div', { key: 'vtools', class: 'ds-g3-vtools', onclick: (e) => e.stopPropagation(), onkeydown: (e) => e.stopPropagation() },
                h('button', { type: 'button', 'aria-pressed': pinned === p.videoKey ? 'true' : 'false', 'aria-label': (pinned === p.videoKey ? 'Unpin ' : 'Pin ') + (p.name || p.id), onclick: () => onPin(p.videoKey) }, pinned === p.videoKey ? 'Unpin' : 'Pin'),
                onFullscreen ? h('button', { type: 'button', 'aria-label': 'Full screen ' + (p.name || p.id), onclick: (e) => onFullscreen(e.currentTarget.closest('.ds-g3-vtile')) }, 'Full screen') : null) : null,
            Game3LinkBars({ key: 'link', link: p.link }),
            adjustable ? Game3PeerButton({ key: 'peerbtn', name: p.name || p.id, muted: p.localMuted, open: adjusting, onToggle: () => onPeerToggle('tile:' + p.pubkey) }) : null,
            adjusting ? Game3PeerControls({ key: 'peerctl', name: p.name || p.id, volume: p.volume, muted: p.localMuted, onVolume: (v) => onPeerVolume(p.pubkey, v), onMute: (on) => onPeerMute(p.pubkey, on) }) : null,
            guest ? h('span', { class: 'ds-g3-vvia' }, 'via Discord') : null,
            p.muted ? h('span', { class: 'ds-g3-vmo', 'aria-label': 'muted' }, Icon('g3-micoff', { size: 16 })) : null);
    });
    if (!joined) return h('div', { class: 'ds-g3-voice ds-g3-voice-out' },
        notice ? h('div', { key: 'vnotice', class: 'ds-g3-vtip', role: 'alert' }, notice) : null,
        h('p', { key: 'out', class: 'ds-g3-voice-note', role: 'status' }, connecting ? 'Connecting to ' + voiceName + '…' : 'You are not connected to ' + voiceName + '.'),
        h('div', { key: 'outctl', class: 'ds-g3-vctl' },
            connecting ? null : h('button', { key: 'join', type: 'button', class: 'ds-g3-vchat ds-g3-vjoin', onclick: onJoin }, 'Join voice'),
            chatButton('button', chatOpen, chatNew, onChat)));
    return h('div', { class: 'ds-g3-voice' },
        soundToast ? h('div', { key: 'vt', class: 'ds-g3-vtoast', role: 'status' }, soundToast.e + ' ' + soundToast.who + ' played ', h('b', {}, soundToast.name)) : null,
        notice ? h('div', { key: 'vnotice', class: 'ds-g3-vtip', role: 'alert' }, notice) : null,
        h('div', { class: 'ds-g3-tiles' }, tiles),
        h('div', { class: 'ds-g3-sboard', role: 'group', 'aria-label': 'soundboard, keys 1 to 9 play the first nine sounds' }, sounds.map((s, i) => h('span', { key: s.id, class: soundWait ? 'ds-g3-sb-wait' : '', role: 'button', tabindex: '0', 'aria-label': 'play ' + s.name + (i < 9 ? ', key ' + (i + 1) : ''), 'aria-disabled': soundWait ? 'true' : 'false', title: i < 9 ? 'key ' + (i + 1) : '', onclick: () => onSound && onSound(s.id), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSound && onSound(s.id); } } }, s.e + ' ' + s.name))),
        h('div', { key: 'sbwait', class: 'ds-g3-sbwait', role: 'status', 'aria-live': 'polite' }, soundWait ? [soundWait.reason === 'busy' ? 'room is busy, next sound in ' : 'sound cooldown, ready in ', h('span', { key: 'n', 'aria-hidden': 'true' }, String(soundWait.sec)), ' s'] : ''),
        radioOn ? h('div', { key: 'radio-on', class: 'ds-g3-radio-on', role: 'status' }, '📻 ' + (radioName || 'radio') + ' is playing in ' + voiceName + ' ', h('span', { class: 'ds-g3-eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'))) : null,
        h('div', { class: 'ds-g3-vctl' },
            !onRadio ? null : h('div', { class: 'ds-g3-vchat' + (radioOn ? ' lit' : ''), role: 'button', tabindex: '0', 'aria-pressed': radioOn ? 'true' : 'false', onclick: onRadio, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRadio && onRadio(); } } }, '📻 ' + (radioOn ? 'Stop radio' : 'Start radio')),
            chatButton('button', chatOpen, chatNew, onChat),
            !pttHold || !onPttStart ? null : h('button', { key: 'ptt', type: 'button', class: 'ds-g3-vchat ds-g3-vptt' + (pttLive ? ' lit' : ''), 'aria-pressed': pttLive ? 'true' : 'false',
                onpointerdown: (e) => { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); onPttStart(); },
                onpointerup: () => onPttStop(), onpointercancel: () => onPttStop(), onlostpointercapture: () => onPttStop(), onblur: () => onPttStop(),
                onkeydown: (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) onPttStart(); },
                onkeyup: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onPttStop(); } },
                oncontextmenu: (e) => e.preventDefault(),
            }, 'Hold to talk'),
            h('button', { type: 'button', class: 'ds-g3-vcbtn' + (micMuted ? ' off' : ''), title: micMuted ? 'Unmute' : 'Mute', 'aria-label': micMuted ? 'unmute microphone' : 'mute microphone', 'aria-pressed': micMuted ? 'true' : 'false', onclick: onMic },
                Icon(micMuted ? 'ref-micoff' : 'ref-mic', { size: 26 })),
            h('button', { key: 'vcam', type: 'button', class: 'ds-g3-vcbtn ds-g3-vcam' + (camera ? ' on' : ''), title: camera ? 'Turn camera off' : 'Turn camera on', 'aria-label': camera ? 'turn camera off' : 'turn camera on', 'aria-pressed': camera ? 'true' : 'false', onclick: onCamera },
                Icon('g3-camera', { size: 22 })),
            !onScreen || !canShare ? null : h('button', { key: 'vscreen', type: 'button', class: 'ds-g3-vcbtn ds-g3-vscreen' + (sharing ? ' sharing' : ''), title: sharing ? 'Stop sharing your screen' : 'Share your screen', 'aria-label': sharing ? 'stop sharing your screen' : 'share your screen', 'aria-pressed': sharing ? 'true' : 'false', onclick: onScreen },
                Icon('screen', { size: 26 })),
            !onSettings ? null : h('button', { key: 'vset', type: 'button', class: 'ds-g3-vcbtn', title: 'Voice and video settings', 'aria-label': 'voice and video settings', onclick: onSettings },
                Icon('ref-gear', { size: 26 })),
            h('button', { type: 'button', class: 'ds-g3-vcbtn ds-g3-vhang', title: 'Disconnect', 'aria-label': 'disconnect from voice', onclick: onLeave },
                Icon('ref-hangup', { size: 26 }))),
        sharing ? h('div', { key: 'sharing', class: 'ds-g3-vtip', role: 'status' }, 'You are sharing your screen with ' + voiceName + '.') : null,
        !onScreen || canShare ? null : h('div', { key: 'noshare', class: 'ds-g3-vtip ds-g3-vnoshare', role: 'note' }, 'This browser cannot share your screen. You can still watch what others share; to share, use a desktop browser.'),
        h('div', { key: 'vtip', class: 'ds-g3-vtip' }, micHint(micMuted, activated) + ' · only people in ' + voiceName + ' hear you · the soundboard plays for everyone in here'));
}
