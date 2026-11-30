const HUES = [264, 145, 25, 330, 200, 85];

export const game3Hue = (s) => {
    let h = 0;
    for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return HUES[h % HUES.length];
};

const IMAGE_RE = /^(https:\/\/[^\s"'<>()\\]{3,1900}|data:image\/(png|jpeg|webp|gif|svg\+xml);(base64|utf8),[^\s"'<>\\]{8,60000})$/i;
const COLOUR_RE = /^#[0-9a-f]{6}$/i;

let avatars = {};
let accents = {};

export const game3SetAvatars = (map, accentMap) => { avatars = map || {}; accents = accentMap || {}; };

export const game3SafeImage = (u) => (typeof u === 'string' && IMAGE_RE.test(u.trim()) ? u.trim() : '');

export const game3CssUrl = (u) => 'url("' + String(u).replace(/["\\\n\r()]/g, (c) => '%' + c.charCodeAt(0).toString(16)) + '")';

const imageState = new Map();
let onImageReady = null;
export const game3OnAvatarReady = (fn) => { onImageReady = fn; };

const imageReady = (u) => {
    if (u.startsWith('data:')) return true;
    const st = imageState.get(u);
    if (st) return st === 'ok';
    if (typeof Image === 'undefined') return true;
    if (imageState.size > 500) imageState.delete(imageState.keys().next().value);
    imageState.set(u, 'loading');
    const im = new Image();
    im.referrerPolicy = 'no-referrer';
    im.onload = () => { imageState.set(u, 'ok'); if (onImageReady) onImageReady(); };
    im.onerror = () => { imageState.set(u, 'bad'); };
    im.src = u;
    return false;
};

export const game3AvatarUrl = (id, override) => {
    const u = game3SafeImage(override || (id ? avatars[id] : ''));
    return u && imageReady(u) ? u : '';
};

export const game3AvatarBg = (name, id, override) => {
    const accent = id && COLOUR_RE.test(accents[id] || '') ? accents[id] : '';
    const base = accent || 'oklch(.62 .16 ' + game3Hue(name) + ')';
    const url = game3AvatarUrl(id, override);
    return url ? game3CssUrl(url) + ' center/cover no-repeat, ' + base : base;
};

export const game3AvInitial = (text, id, override) => (game3AvatarUrl(id, override) ? '' : text);

export const game3AvatarFont = (size) => Math.round(size * 0.42) + 'px';
