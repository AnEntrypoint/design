export const inkOn = (color) => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(color || ''));
    if (!m) return '';
    const [r, g, b] = m.slice(1).map((x) => { const v = parseInt(x, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25 ? '#060607' : '';
};

export const inkStyle = (color, name = '--g3-ink') => { const ink = inkOn(color); return ink ? ';' + name + ':' + ink : ''; };
