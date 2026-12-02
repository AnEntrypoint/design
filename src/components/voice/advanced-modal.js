import * as webjsx from '../../../vendor/webjsx/index.js';
import { Icon } from '../shell.js';
import { SettingsSection, SettingsRow, SettingsRowToggle, SettingsRowSelect } from './settings-row.js';
import { FOCUSABLE_SEL, trapTabKey } from '../editor-primitives/shared.js';
const h = webjsx.createElement;

let keyHandler = null;
let restoreEl = null;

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

function presetSection(advanced, onPreset) {
    const list = advanced.presets || [];
    if (!list.length || !onPreset) return null;
    const matches = (p) => Object.entries(p.patch).every(([k, v]) => String(advanced.values[k]) === String(v));
    return SettingsSection({ title: 'Presets', children: list.map((p) => SettingsRow({ icon: 'blank', label: p.label, description: p.help,
        action: h('button', { type: 'button', class: 'vx-btn' + (matches(p) ? ' vx-btn-primary' : ''), 'aria-pressed': matches(p) ? 'true' : 'false', 'aria-label': 'Use the ' + p.label + ' preset', onclick: () => onPreset(p.id) }, matches(p) ? 'In use' : 'Use') })) });
}

function videoRows(adv, advanced, onPreview) {
    const hubbed = advanced.room && advanced.room.mode === 'hub';
    const path = hubbed
        ? 'The room runs through a hub: your size, rate and cap shape what you upload to it, and the hub re-encodes the picture with its own cap and codec before the others get it.'
        : 'With direct connections the others receive what you send.';
    return [
        deviceRow('Camera device', 'video', advanced.videoDevices, advanced.videoId, adv),
        SettingsRow({ icon: 'blank', label: 'Camera preview', description: 'Only you see it. Nothing is sent to the room.',
            action: onPreview ? h('button', { type: 'button', class: 'vx-btn', 'aria-pressed': advanced.preview ? 'true' : 'false', onclick: () => onPreview(!advanced.preview) }, advanced.preview ? 'Stop preview' : 'Preview camera') : null }),
        advanced.preview ? h('video', { key: 'preview', class: 'vx-adv-preview' + (advanced.values.mirrorPreview ? ' mirror' : ''), 'data-video-peer': 'preview', autoplay: true, playsinline: true, muted: true, 'aria-label': 'your camera preview' }) : null,
        SettingsRow({ icon: 'blank', label: 'What reaches the others', description: path + ' Discord receives no camera or screen video: the bridge carries audio only.' }),
    ].filter(Boolean);
}

function roomSection(advanced, onRoom) {
    const r = advanced.room;
    if (!r) return null;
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
    return SettingsSection({ title: 'Room quality', children: [SettingsRow({ icon: 'blank', label: 'Effective quality', description: line }), discord, ...adminRows] });
}

export function VoiceAdvancedModal({ open = false, advanced = null, onPreset, onTestSound, onPreview, onClose, onSet, onReset, onPeer, onDevice, onProfile, onExport, onImport, onRejoin, onRoom } = {}) {
    if (!open || !advanced) return null;
    const adv = { ...advanced, onSet, onReset, onDevice, onPeer };
    if (!restoreEl && typeof document !== 'undefined') restoreEl = document.activeElement;
    const trigger = restoreEl;
    let detach = null;
    const close = () => {
        if (detach) { detach(); detach = null; }
        restoreEl = null;
        if (trigger && trigger.focus && document.contains(trigger)) trigger.focus();
        onClose && onClose();
    };
    const groups = [];
    for (const def of advanced.schema) { let g = groups.find((x) => x.title === def.group); if (!g) { g = { title: def.group, defs: [] }; groups.push(g); } g.defs.push(def); }
    const needsRejoin = advanced.connected && advanced.schema.some((d) => d.apply === 'rejoin');
    const sections = groups.map((g) => SettingsSection({
        title: g.title,
        children: [
            ...(g.title === 'Capture' ? [deviceRow('Input device', 'input', advanced.inputDevices, advanced.inputId, adv)] : []),
            ...(g.title === 'Playback' ? [deviceRow('Output device', 'output', advanced.outputDevices, advanced.outputId, adv)] : []),
            ...(g.title === 'Playback' && onTestSound ? [SettingsRow({ icon: 'blank', label: 'Test sound', description: 'A short tone on the chosen speaker. Only you hear it; nothing is sent to the room.', action: h('button', { type: 'button', class: 'vx-btn', onclick: () => onTestSound() }, 'Play test sound') })] : []),
            ...(g.title === 'Camera' ? videoRows(adv, advanced, onPreview) : []),
            ...g.defs.map((d) => rowFor(d, advanced.values, advanced.defaults, adv)),
        ]
    }));
    const peerRows = advanced.peers.map((p) => SettingsRow({
        icon: 'blank', label: p.name || p.key.slice(0, 8), description: 'Above 100% is boosted and passes through the limiter.',
        action: h('div', { class: 'vx-adv-ctl' },
            h('input', { type: 'range', class: 'vx-stg-range', min: '0', max: '3', step: '0.05', value: String(p.volume), 'aria-label': 'Volume for ' + (p.name || p.key.slice(0, 8)), oninput: (e) => onPeer(p.key, parseFloat(e.target.value)) }),
            h('span', { class: 'vx-stg-range-val' }, Math.round(p.volume * 100) + '%'),
            resetBtn('volume for ' + (p.name || p.key.slice(0, 8)), p.volume === 1, () => onPeer(p.key, 1)))
    }));
    return h('div', {
        class: 'vx-modal-backdrop',
        onclick: (e) => { if (e.target === e.currentTarget) close(); },
        ref: (el) => {
            if (!el) return;
            const dialog = el.querySelector('.vx-modal');
            const onKey = (e) => {
                if (!document.contains(el)) { if (detach) { detach(); detach = null; } return; }
                if (e.key === 'Escape') { e.preventDefault(); close(); return; }
                if (dialog) trapTabKey(dialog, e);
            };
            if (keyHandler) document.removeEventListener('keydown', keyHandler);
            document.addEventListener('keydown', onKey);
            keyHandler = onKey;
            detach = () => { document.removeEventListener('keydown', onKey); if (keyHandler === onKey) keyHandler = null; };
            setTimeout(() => { const t = dialog && dialog.querySelector(FOCUSABLE_SEL); if (t) t.focus(); else if (dialog) dialog.focus(); }, 0);
        }
    },
        h('div', { class: 'vx-modal vx-adv', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Advanced voice settings', tabindex: '-1' },
            h('div', { class: 'vx-modal-head' },
                h('h2', { class: 'vx-modal-title' }, 'Advanced voice and video'),
                h('button', { type: 'button', class: 'vx-modal-x', 'aria-label': 'close', onclick: close }, Icon('x'))
            ),
            h('div', { class: 'vx-modal-body' },
                roomSection(advanced, onRoom),
                presetSection(advanced, onPreset),
                ...sections,
                SettingsSection({ title: 'Volume per person', children: peerRows.length ? peerRows : [SettingsRow({ icon: 'blank', label: 'Nobody else is in the voice room', description: 'Join a voice room to set a volume for each person.' })] }),
                SettingsSection({ title: 'Profile and backup', children: [
                    SettingsRow({ icon: 'blank', label: 'Profile for this microphone', description: advanced.hasProfile ? 'A profile is saved for this input device and loads when you pick it.' : 'Save the current settings so they load whenever you pick this input device.',
                        action: h('div', { class: 'vx-adv-ctl' },
                            h('button', { type: 'button', class: 'vx-btn', onclick: () => onProfile('save') }, advanced.hasProfile ? 'Update profile' : 'Save profile'),
                            h('button', { type: 'button', class: 'vx-btn', disabled: advanced.hasProfile ? null : true, onclick: () => onProfile('delete') }, 'Delete')) }),
                    SettingsRow({ icon: 'blank', label: 'Settings file', description: 'Export every setting, per person volume and device profile to a file, or import one.',
                        action: h('div', { class: 'vx-adv-ctl' },
                            h('button', { type: 'button', class: 'vx-btn', onclick: onExport }, 'Export'),
                            h('label', { class: 'vx-btn vx-adv-import' }, 'Import',
                                h('input', { type: 'file', accept: 'application/json,.json', class: 'vx-adv-file', 'aria-label': 'Import voice settings file', onchange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) onImport(f); } }))) }),
                ] }),
            ),
            h('div', { class: 'vx-modal-foot' },
                needsRejoin ? h('button', { type: 'button', class: 'vx-btn', onclick: onRejoin }, 'Rejoin voice now') : null,
                h('button', { type: 'button', class: 'vx-btn', onclick: () => onReset(null) }, 'Reset all to defaults'),
                h('button', { type: 'button', class: 'vx-btn vx-btn-primary', onclick: close }, 'Done')
            )
        )
    );
}
