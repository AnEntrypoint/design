import * as webjsx from '../../../vendor/webjsx/index.js';
import { Icon } from '../shell.js';
import { SettingsSection, SettingsRow, SettingsRowToggle, SettingsRowSelect } from './settings-row.js';
import { VadProfileControl } from './vad-profile.js';
const h = webjsx.createElement;

export function micTestControl(test, onTest, onLoopback) {
    return h('div', { class: 'vx-mictest' },
        h('button', { key: 'run', type: 'button', class: 'vx-btn' + (test ? ' vx-btn-primary' : ''), 'aria-pressed': test ? 'true' : 'false', onclick: () => onTest(!test) }, test ? 'Stop test' : 'Test microphone'),
        h('meter', { key: 'level', class: 'vx-mictest-level', min: '0', max: '100', low: '25', high: '90', optimum: '60', 'data-mic-level': '1', 'aria-label': 'microphone level' }),
        h('p', { key: 'clip', class: 'vx-mictest-clip', role: 'status', 'data-mic-clip': '1', hidden: true }, 'Clipping: lower the input gain or turn the limiter on.'),
        h('label', { key: 'loop', class: 'vx-mictest-loop' }, h('input', { type: 'checkbox', checked: !!(test && test.loopback), disabled: !test, onchange: (e) => onLoopback && onLoopback(e.target.checked) }), h('span', {}, 'Hear myself (use headphones)')),
        h('p', { key: 'note', class: 'vx-mictest-note' }, 'The test stays on this device. Nothing is sent to the room.'));
}

const SECTION_TITLES = { Capture: 'Microphone quality', Processing: 'Microphone processing', Playback: 'Speakers and listening', Camera: 'Camera', 'Screen share': 'Screen share', 'Video from others': 'Video from others', Hub: 'Voice rooms and hub' };
const SECTION_ORDER = ['Capture', 'Processing', 'Playback', 'Camera', 'Screen share', 'Video from others', 'Hub'];
const HUB_TEXT = 'One browser acts as the hub: the first one in the room keeps the role, and if it drops the others agree on a replacement (best measured uplink first) within about 5 seconds. Everyone else sends one stream to the hub (about 70 kbps) and hears the others through it. The hub sends every listener its own voice plus a relayed copy of each other speaker. Measured with everyone talking at once, the hub uploads about 0.07 Mbps with 2 people, 0.23 with 3, 0.5 with 4 and 0.8 to 1.0 with 5; 1.3 with 6 is an estimate. A hub on a 1 Mbps uplink saturates at 5 to 6 people all talking together. With one person talking at a time the hub needs only about 0.05 Mbps per extra listener.';

let query = '';

const fmt = (def, v) => {
    const n = Number(v);
    if (def.unit === 'x') return Math.round(n * 100) + '%';
    if (def.unit === 'kbps' || def.unit === 'ms' || def.unit === 'dB') return (Number.isInteger(n) ? n : n.toFixed(2)) + ' ' + def.unit;
    return def.max <= 1 ? Math.round(n * 100) + '%' : String(n);
};

function resetBtn(label, disabled, onClick) {
    return h('button', { type: 'button', class: 'vx-btn vx-adv-reset', disabled: disabled ? true : null, 'aria-label': 'Reset ' + label + ' to default', onclick: (e) => { e.stopPropagation(); onClick(); } }, 'Reset');
}

function rowFor(def, values, defaults, adv) {
    const value = values[def.key];
    const isDefault = String(value) === String(defaults[def.key]);
    const later = def.apply === 'rejoin' ? (adv.connected ? ' (applies when you rejoin)' : '') : '';
    const desc = (def.help || '') + later;
    const reset = resetBtn(def.label, isDefault, () => adv.onReset(def.key));
    if (def.type === 'toggle') {
        return SettingsRow({
            icon: 'blank', label: def.label, description: desc,
            onClick: () => adv.onSet(def.key, !value),
            action: h('div', { class: 'vx-adv-ctl' },
                h('input', { type: 'checkbox', class: 'vx-stg-toggle', 'aria-label': def.label, checked: value ? true : null, onclick: (e) => e.stopPropagation(), onchange: (e) => adv.onSet(def.key, e.target.checked) }),
                reset)
        });
    }
    if (def.type === 'select') {
        const options = def.options.map(([v, l]) => ({ value: String(v), label: l }));
        return SettingsRow({
            icon: 'blank', label: def.label, description: desc,
            action: h('div', { class: 'vx-adv-ctl' },
                h('div', { class: 'vx-stg-select-wrap' },
                    h('select', { class: 'vx-stg-select', 'aria-label': def.label, onclick: (e) => e.stopPropagation(), onchange: (e) => adv.onSet(def.key, def.options.find(([v]) => String(v) === e.target.value)[0]) },
                        ...options.map((o) => h('option', { key: 'o-' + o.value, value: o.value, selected: o.value === String(value) }, o.label))),
                    Icon('chevron-down')),
                reset)
        });
    }
    return SettingsRow({
        icon: 'blank', label: def.label, description: desc,
        action: h('div', { class: 'vx-adv-ctl' },
            h('input', { type: 'range', class: 'vx-stg-range', min: String(def.min), max: String(def.max), step: String(def.step), value: String(value), 'aria-label': def.label, onclick: (e) => e.stopPropagation(), oninput: (e) => adv.onSet(def.key, parseFloat(e.target.value)) }),
            h('span', { class: 'vx-stg-range-val' }, fmt(def, value)),
            reset)
    });
}

function deviceRow(label, kind, devices, id, adv) {
    const options = (devices && devices.length ? devices : [{ value: '', label: 'System default' }]).map((d) => ({ value: d.value, label: d.label }));
    return SettingsRowSelect({ icon: kind === 'input' ? 'mic' : kind === 'video' ? 'camera' : 'speaker', label, ariaLabel: label, value: id == null ? '' : id, options, onChange: (v) => adv.onDevice(kind, v || null) });
}

const item = (key, text, node) => (node ? { key, text: text.toLowerCase(), node } : null);

const defItem = (def, adv) => item(def.key, def.label + ' ' + (def.help || ''), rowFor(def, adv.values, adv.defaults, adv));

function roomRows(advanced, onRoom) {
    const r = advanced.room;
    if (!r) return [];
    const line = r.mode === 'direct'
        ? 'Direct connections: everyone hears each other at each sender own bitrate. You send at ' + r.ownKbps + ' kbps.'
        : (r.bitrateKbps == null
            ? 'The room hub (' + r.name + ') has not published its encode settings yet. You send at ' + r.ownKbps + ' kbps.'
            : 'Hub ' + (r.self ? 'is you' : r.name) + ' re-encodes everyone at ' + r.bitrateKbps + ' kbps, ' + (r.stereo ? 'stereo' : 'mono') + ', FEC ' + (r.fec ? 'on' : 'off') + (r.source === 'admin' ? ' (set by a room admin)' : ' (the hub\'s own setting)') + '. You send at ' + r.ownKbps + ' kbps, so your voice reaches the room at about ' + r.effectiveKbps + ' kbps.');
    const policy = r.policy;
    const adminRows = advanced.canAdminRoom ? [
        SettingsRow({ icon: 'blank', label: 'Room hub bitrate (admin)', description: policy ? 'Set for everyone: the hub must follow it.' : 'No admin setting: the hub uses its own.',
            action: h('div', { class: 'vx-adv-ctl' },
                h('input', { type: 'range', class: 'vx-stg-range', min: '8', max: '510', step: '1', value: String(policy ? policy.bitrateKbps : (r.bitrateKbps || 128)), 'aria-label': 'Room hub bitrate', onchange: (e) => onRoom({ bitrateKbps: parseInt(e.target.value, 10), stereo: policy ? policy.stereo : true, fec: policy ? policy.fec : true }) }),
                h('span', { class: 'vx-stg-range-val' }, policy ? policy.bitrateKbps + ' kbps' : 'hub default'),
                h('button', { type: 'button', class: 'vx-btn vx-adv-reset', disabled: policy ? null : true, 'aria-label': 'Clear the room policy', onclick: () => onRoom(null) }, 'Clear')) }),
        SettingsRowToggle({ icon: 'blank', label: 'Room stereo (admin)', checked: policy ? policy.stereo : true, onToggle: (v) => onRoom({ bitrateKbps: policy ? policy.bitrateKbps : (r.bitrateKbps || 128), stereo: v, fec: policy ? policy.fec : true }) }),
        SettingsRowToggle({ icon: 'blank', label: 'Room forward error correction (admin)', checked: policy ? policy.fec : true, onToggle: (v) => onRoom({ bitrateKbps: policy ? policy.bitrateKbps : (r.bitrateKbps || 128), stereo: policy ? policy.stereo : true, fec: v }) }),
    ] : [];
    const discord = SettingsRow({ icon: 'blank', label: 'If this room is bridged to Discord', description: 'Discord gets audio only. The bridge re-encodes it at no more than the Discord server voice bitrate (96 kbps unless the server is boosted) in 20 ms packets, so a higher bitrate or another packet length here does not reach Discord.' });
    return [SettingsRow({ icon: 'blank', label: 'Effective quality', description: line }), discord, ...adminRows];
}

function modeItems({ mode, mic, toggles, soundRows, onChange }) {
    return [
        mic ? item('mic', mic.label + ' ' + mic.help, SettingsRowToggle({ icon: 'blank', label: mic.label, description: mic.help, checked: !!mic.on, onToggle: () => mic.toggle && mic.toggle() })) : null,
        item('mode', 'voice mode push to talk voice activity ptt vad', SettingsRow({ icon: 'blank', label: 'How your microphone opens', description: mode === 'vad' ? 'It opens by itself when you speak; set the sensitivity under Microphone processing.' : 'It opens while you hold the talk button or key; pick the key under Microphone processing.',
            action: h('div', { class: 'vx-segmented', role: 'group', 'aria-label': 'mode' },
                [['ptt', 'Push to talk'], ['vad', 'Voice activity']].map(([m, l]) => h('button', { key: 'm-' + m, type: 'button', class: 'vx-seg' + (m === mode ? ' vx-seg-on' : ''), 'aria-pressed': m === mode ? 'true' : 'false', onclick: () => onChange({ mode: m }) }, l))) })),
        ...soundRows.map(([key, label, help]) => item(key, label + ' ' + help, SettingsRowToggle({ icon: 'blank', label, description: help, checked: !!toggles[key], onToggle: (v) => toggles.set(key, v) }))),
    ].filter(Boolean);
}

function sectionItems(group, v, acts) {
    const adv = v.adv;
    const defs = adv.schema.filter((d) => d.group === group).map((d) => defItem(d, adv));
    if (group === 'Capture') return [
        item('input', 'input device microphone', deviceRow('Input device', 'input', v.advanced.inputDevices, v.advanced.inputId, adv)),
        acts.micTestStart ? item('mictest', 'microphone test level clipping hear myself', h('div', { class: 'vx-stg-row' }, micTestControl(v.micTest, (on) => acts.micTestStart(on), (on) => acts.micTestLoopback && acts.micTestLoopback(on)))) : null,
        ...defs,
    ].filter(Boolean);
    if (group === 'Processing') return [
        ...defs,
        v.vadProfiles.length ? item('clip', 'voice thread clip filter', h('div', { class: 'vx-stg-row vx-stg-row-stack' }, h('div', { class: 'vx-stg-row-label' }, 'Voice thread clip filter'), VadProfileControl({ value: v.vadProfile, profiles: v.vadProfiles, variant: 'vx', onChange: (id) => acts.voiceThreadVadProfile && acts.voiceThreadVadProfile(id) }))) : null,
    ].filter(Boolean);
    if (group === 'Playback') return [
        item('output', 'output device speaker headphones', deviceRow('Output device', 'output', v.advanced.outputDevices, v.advanced.outputId, adv)),
        acts.voiceTestSound ? item('testsound', 'test sound speaker', SettingsRow({ icon: 'blank', label: 'Test sound', description: 'A short tone on the chosen speaker. Only you hear it; nothing is sent to the room.', action: h('button', { type: 'button', class: 'vx-btn', onclick: () => acts.voiceTestSound() }, 'Play test sound') })) : null,
        ...defs,
    ].filter(Boolean);
    if (group === 'Camera') {
        const a = v.advanced;
        const path = a.room && a.room.mode === 'hub' ? 'The room runs through a hub: your size, rate and cap shape what you upload to it, and the hub re-encodes the picture with its own cap and codec before the others get it.' : 'With direct connections the others receive what you send.';
        return [
            item('cameradevice', 'camera device webcam', deviceRow('Camera device', 'video', a.videoDevices, a.videoId, adv)),
            item('preview', 'camera preview mirror', SettingsRow({ icon: 'blank', label: 'Camera preview', description: 'Only you see it. Nothing is sent to the room.', action: acts.voicePreview ? h('button', { type: 'button', class: 'vx-btn', 'aria-pressed': a.preview ? 'true' : 'false', onclick: () => acts.voicePreview(!a.preview) }, a.preview ? 'Stop preview' : 'Preview camera') : null })),
            a.preview ? item('previewvideo', 'camera preview', h('video', { class: 'vx-adv-preview' + (a.values.mirrorPreview ? ' mirror' : ''), 'data-video-peer': 'preview', autoplay: true, playsinline: true, muted: true, 'aria-label': 'your camera preview' })) : null,
            item('reach', 'what reaches the others hub discord', SettingsRow({ icon: 'blank', label: 'What reaches the others', description: path + ' Discord receives no camera or screen video: the bridge carries audio only.' })),
            ...defs,
        ].filter(Boolean);
    }
    if (group === 'Screen share') return [
        v.canShare ? null : item('noshare', 'screen share not available', SettingsRow({ icon: 'blank', label: 'This browser cannot share your screen', description: 'You can still watch what others share. These settings apply on a desktop browser.' })),
        ...defs,
    ].filter(Boolean);
    if (group === 'Hub') return [
        ...roomRows(v.advanced, acts.voiceAdvancedRoom).map((node, i) => item('room' + i, 'room quality hub discord bitrate stereo admin', node)),
        item('hubnow', 'current hub', SettingsRow({ icon: 'blank', label: 'Current hub', description: v.hubLine || 'Join a voice room to see which browser is its hub.' })),
        ...defs,
        item('carry', 'pass audio through another person no direct connection', SettingsRowToggle({ icon: 'blank', label: 'Pass audio through another person', description: 'On unless you turn it off. When two people cannot connect directly, a third who reaches both passes their audio on, sealed so that they cannot listen to it. With this on your device does that for others and has it done for you.', checked: v.carry !== false, onToggle: (on) => acts.voiceSettingsChange({ carry: on }) })),
        item('turn', 'force turn relay network', SettingsRowToggle({ icon: 'blank', label: 'Relay-only calls', description: 'Off unless you turn it on; for you only. Calls go through your own relay server (below): the others see its address, not yours, and no public STUN server is asked anything. Sound takes the detour through it, which adds delay. Without a relay server you cannot join a call. Applies from your next join.', checked: v.forceTurn, onToggle: (on) => acts.voiceSettingsChange({ forceTurn: on }) })),
        v.relay ? item('turnserver', 'relay server turn address password firewall check', relayRow(v.relay, acts)) : null,
        item('hubhow', 'how voice rooms connect relay hub upload', SettingsRow({ icon: 'blank', label: 'One relay hub per room', description: HUB_TEXT })),
    ].filter(Boolean);
    return defs;
}

const relayRow = (relay, acts) => {
    const read = () => { const el = document.getElementById('vx-turn-list'); return el ? el.value : relay.text; };
    return h('div', { key: 'turnserver', class: 'vx-relay' },
        h('label', { class: 'ds-g3-hint', for: 'vx-turn-list' }, 'Relay servers (TURN), one a line: address, user name, password. None is set by default, and people behind strict networks may then fail to connect. They stay on this device.'),
        h('textarea', { id: 'vx-turn-list', class: 'ds-g3-fi', rows: '2', spellcheck: 'false', autocomplete: 'off', placeholder: 'turn:turn.example.org:3478 name password', value: relay.text, onkeydown: (e) => e.stopPropagation() }),
        h('div', { class: 'vx-adv-ctl' },
            h('button', { type: 'button', class: 'vx-btn', id: 'vx-turn-save', onclick: () => acts.voiceTurnSave(read()) }, 'Save'),
            h('button', { type: 'button', class: 'vx-btn', id: 'vx-turn-check', onclick: () => acts.voiceTurnCheck(read()) }, 'Check relay')),
        h('p', { class: 'ds-g3-hint', id: 'vx-turn-report', role: 'status' }, relay.report || ''));
};

export function VoiceSettingsPage({ voice = null, mic = null, toggles = {}, soundRows = [], acts = {}, onRender } = {}) {
    const title = h('h2', { key: 'h' }, 'Voice & Audio');
    const advanced = voice && voice.advanced;
    if (!advanced) return [title, h('p', { key: 'wait', class: 'ds-g3-hint', role: 'status' }, 'Voice is still starting. This page fills in as soon as it is ready.')];
    const adv = { ...advanced, onSet: acts.voiceAdvancedSet, onReset: acts.voiceAdvancedReset, onDevice: acts.voiceAdvancedDevice };
    const v = { ...voice, adv, advanced, vadProfiles: voice.vadProfiles || [] };
    const render = () => onRender && onRender();
    const changed = (keys) => keys.filter((k) => String(advanced.values[k]) !== String(advanced.defaults[k]));
    const section = (id, name, items, reset) => ({ id, name, items: items.filter(Boolean), reset });
    const groups = [...new Set([...SECTION_ORDER, ...advanced.schema.map((d) => d.group)])].filter((g) => advanced.schema.some((d) => d.group === g));
    const peers = advanced.peers;
    const presets = (advanced.presets || []).map((p) => {
        const inUse = Object.entries(p.patch).every(([k, val]) => String(advanced.values[k]) === String(val));
        return item('preset-' + p.id, p.label + ' preset ' + p.help, SettingsRow({ icon: 'blank', label: p.label, description: p.help, action: h('button', { type: 'button', class: 'vx-btn' + (inUse ? ' vx-btn-primary' : ''), 'aria-pressed': inUse ? 'true' : 'false', 'aria-label': 'Use the ' + p.label + ' preset', onclick: () => acts.voicePreset(p.id) }, inUse ? 'In use' : 'Use') }));
    });
    const sections = [
        section('mode', 'Voice mode and sounds', modeItems({ mode: voice.mode, mic, toggles: { ...toggles, set: acts.setGamePref }, soundRows, onChange: acts.voiceSettingsChange }),
            { disabled: voice.mode === 'ptt' && soundRows.every(([k]) => toggles[k]), run: () => { acts.voiceSettingsChange({ mode: 'ptt' }); soundRows.forEach(([k]) => acts.setGamePref(k, true)); } }),
        section('bridge', 'Discord bridge and moderation', (voice.bridge || []).map((r) => item('bridge-' + r.key, 'discord bridge moderation ' + r.label + ' ' + r.description, SettingsRow({ icon: 'blank', label: r.label, description: r.description }))), null),
        section('presets', 'Presets', presets, null),
        ...groups.map((g) => {
            const keys = advanced.schema.filter((d) => d.group === g).map((d) => d.key);
            const turn = g === 'Hub' && voice.forceTurn;
            return section(g, SECTION_TITLES[g] || g, sectionItems(g, v, acts), { disabled: !changed(keys).length && !turn, run: () => { acts.voiceResetKeys(changed(keys)); if (turn) acts.voiceSettingsChange({ forceTurn: false }); } });
        }),
        section('people', 'Volume per person', peers.length ? peers.map((p) => {
            const name = p.name || p.key.slice(0, 8);
            return item('peer-' + p.key, 'volume per person ' + name, SettingsRow({ icon: 'blank', label: name, description: 'Above 100% is boosted and passes through the limiter.', action: h('div', { class: 'vx-adv-ctl' },
                h('input', { type: 'range', class: 'vx-stg-range', min: '0', max: '3', step: '0.05', value: String(p.volume), 'aria-label': 'Volume for ' + name, oninput: (e) => acts.voiceAdvancedPeer(p.key, parseFloat(e.target.value)) }),
                h('span', { class: 'vx-stg-range-val' }, Math.round(p.volume * 100) + '%'),
                resetBtn('volume for ' + name, p.volume === 1, () => acts.voiceAdvancedPeer(p.key, 1))) }));
        }) : [item('nobody', 'volume per person', SettingsRow({ icon: 'blank', label: 'Nobody else is in the voice room', description: 'Join a voice room to set a volume for each person.' }))],
            peers.length ? { disabled: peers.every((p) => p.volume === 1), run: () => peers.forEach((p) => acts.voiceAdvancedPeer(p.key, 1)) } : null),
        section('backup', 'Profile and backup', [
            item('profile', 'profile for this microphone save', SettingsRow({ icon: 'blank', label: 'Profile for this microphone', description: advanced.hasProfile ? 'A profile is saved for this input device and loads when you pick it.' : 'Save the current settings so they load whenever you pick this input device.', action: h('div', { class: 'vx-adv-ctl' },
                h('button', { type: 'button', class: 'vx-btn', onclick: () => acts.voiceAdvancedProfile('save') }, advanced.hasProfile ? 'Update profile' : 'Save profile'),
                h('button', { type: 'button', class: 'vx-btn', disabled: advanced.hasProfile ? null : true, onclick: () => acts.voiceAdvancedProfile('delete') }, 'Delete')) })),
            item('file', 'settings file export import backup', SettingsRow({ icon: 'blank', label: 'Settings file', description: 'Export every setting, per person volume and device profile to a file, or import one.', action: h('div', { class: 'vx-adv-ctl' },
                h('button', { type: 'button', class: 'vx-btn', onclick: () => acts.voiceAdvancedExport() }, 'Export'),
                h('label', { class: 'vx-btn vx-adv-import' }, 'Import', h('input', { type: 'file', accept: 'application/json,.json', class: 'vx-adv-file', 'aria-label': 'Import voice settings file', onchange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) acts.voiceAdvancedImport(f); } }))) })),
            item('resetall', 'reset all voice settings to defaults', SettingsRow({ icon: 'blank', label: 'Every voice setting', description: 'Back to how the app ships. Per person volumes and saved profiles stay.', action: h('button', { type: 'button', class: 'vx-btn', onclick: () => acts.voiceAdvancedReset(null) }, 'Reset all to defaults') })),
        ], null),
    ];
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (text) => words.every((w) => text.includes(w));
    const shown = sections.map((s) => ({ ...s, items: matches(s.name.toLowerCase()) ? s.items : s.items.filter((i) => matches(i.text + ' ' + s.name.toLowerCase())) })).filter((s) => s.items.length);
    const needsRejoin = advanced.connected && advanced.schema.some((d) => d.apply === 'rejoin');
    return [title,
        h('div', { key: 'vpage', class: 'vx-adv vx-page' },
            h('div', { key: 'find', class: 'vx-page-find' },
                h('input', { type: 'search', class: 'vx-page-search', placeholder: 'Search voice and video settings', 'aria-label': 'Search voice and video settings', value: query, oninput: (e) => { query = e.target.value; render(); } }),
                needsRejoin ? h('button', { key: 'rejoin', type: 'button', class: 'vx-btn', onclick: () => acts.voiceAdvancedRejoin() }, 'Rejoin voice now') : null),
            h('p', { key: 'live', class: 'ds-g3-hint' }, 'Changes apply at once and are kept on this device.'),
            shown.length ? null : h('p', { key: 'none', class: 'ds-g3-hint', role: 'status' }, 'No setting matches that search.'),
            ...shown.map((s) => h('section', { key: 'sec-' + s.id, class: 'vx-page-section', 'data-voice-section': s.id, 'aria-label': s.name },
                h('div', { key: 'head', class: 'vx-page-head' },
                    h('h6', {}, s.name),
                    s.reset ? h('button', { type: 'button', class: 'vx-btn vx-page-reset', disabled: s.reset.disabled ? true : null, 'aria-label': 'Reset ' + s.name + ' to defaults', onclick: () => s.reset.run() }, 'Reset section') : null),
                h('div', { key: 'rows', class: 'vx-stg-group' }, ...s.items.map((i) => h('div', { key: i.key, class: 'vx-page-item' }, i.node))))))];
}
