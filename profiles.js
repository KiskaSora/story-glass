const SGProfiles = (() => {
    const absent = Symbol('unchanged');
    const globalKey = 'global:defaults';
    const general = ['enabled', 'theme', 'avatarSize', 'opacity', 'blur', 'blurEnabled', 'renderDepth',
        'radius', 'accent', 'compact', 'hideScores', 'hideRaw', 'autoDetect', 'clean', 'panelPosition', 'autoPrompt', 'promptLanguage', 'promptFormat', 'scoreSource', 'relationshipTimeline', 'compactScene', 'autoRepair'];
    const collections = ['profiles', 'groups', 'metrics'];
    const plain = value => value && typeof value === 'object' && !Array.isArray(value);
    function own(object, key) { return Object.hasOwn(object ?? {}, key); }
    const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const validKey = key => !['__proto__', 'prototype', 'constructor'].includes(key);

    function fileId(value) {
        const id = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
        return id && id.length <= 500 && !/[\\/\u0000-\u001f]/.test(id) ? id.replace(/\.jsonl$/i, '') : '';
    }

    function cardId(avatar, group) {
        if (group != null && String(group) !== '') {
            const value = fileId(group);
            return value ? 'group:' + value : '';
        }
        return typeof avatar === 'string' && avatar !== 'none' && fileId(avatar) ? 'card:' + avatar : '';
    }

    function locator(card, name) {
        return 'locator:chat:' + JSON.stringify([card, name]);
    }

    function integrity(c) {
        const value = c?.chatMetadata?.integrity;
        return typeof value === 'string' && /^[a-z0-9_-]{16,128}$/i.test(value) ? value : '';
    }

    function identity(c, values) {
        if (!c) return { card: '', chat: '', name: '', owner: '', tag: '' };
        const avatar = c.characters?.[c.characterId]?.avatar;
        const owner = cardId(avatar, c.groupId);
        const card = values?.['locator:card:' + owner] || owner;
        const raw = c.getCurrentChatId?.() ?? c.chatId;
        const name = fileId(raw);
        if (!owner || !name) return { card, chat: '', name, owner, tag: '' };
        const tag = integrity(c);
        const saved = values?.[locator(card, name)];
        // Older files can be reopened with an integrity ID minted only in memory by SillyTavern.
        // Keep a confirmed filename alias until the host reports deletion of that save.
        const compatible = saved?.id && !saved.retired;
        const stable = tag ? JSON.stringify([card, 'integrity', tag]) : '';
        const parentFile = fileId(c.chatMetadata?.main_chat);
        const copiedFromParent = stable && parentFile && name !== parentFile
            && values?.[chatKey(stable)]?.name === parentFile;
        const fallbackKey = saved?.retired ? [card, 'new-file', name, saved.generation] : [card, 'file', name];
        const chat = compatible ? saved.id : stable && !copiedFromParent ? stable : JSON.stringify(fallbackKey);
        return { card, chat, name, raw: String(raw), owner, tag };
    }

    function defaults(raw) {
        return Object.fromEntries(general.filter(key => own(raw, key)).map(key => [key, raw[key]]));
    }

    // Collection items are patched by stable local ID, so an unrelated card change
    // still reaches a chat whose exception mentions only one item.
    function changes(base, current, root = true) {
        if (equal(base, current)) return absent;
        if (!plain(base) || !plain(current)) return { value: current };
        const fields = {};
        for (const key of new Set([...Object.keys(base), ...Object.keys(current)])) {
            if (!validKey(key) || root && key === 'scope') continue;
            if (!own(current, key)) fields[key] = { delete: true };
            else if (root && collections.includes(key) && Array.isArray(base[key]) && Array.isArray(current[key])) {
                const previous = new Map(base[key].map(item => [item.id, item]));
                const next = new Map(current[key].map(item => [item.id, item]));
                const removed = [...previous.keys()].filter(id => !next.has(id));
                const items = [];
                for (const [id, value] of next) {
                    const patch = changes(previous.get(id), value, false);
                    if (patch !== absent) items.push([id, patch]);
                }
                const before = [...previous.keys()], after = [...next.keys()];
                const defaultOrder = before.filter(id => next.has(id)).concat(after.filter(id => !previous.has(id)));
                const order = equal(defaultOrder, after) ? null : after;
                if (removed.length || items.length || order) fields[key] = { items, removed, order };
            } else {
                const patch = changes(base[key], current[key], false);
                if (patch !== absent) fields[key] = patch;
            }
        }
        return Object.keys(fields).length ? { fields } : absent;
    }

    function diff(base, current) {
        const patch = changes(base, current);
        return patch === absent ? {} : patch;
    }

    function apply(base, patch) {
        if (!plain(patch)) return base;
        if (own(patch, 'value')) return patch.value;
        if (Array.isArray(patch.items)) {
            const items = new Map((Array.isArray(base) ? base : []).map(item => [item.id, item]));
            for (const id of Array.isArray(patch.removed) ? patch.removed : []) items.delete(id);
            for (const entry of patch.items) {
                if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue;
                const [id, delta] = entry;
                const next = apply(items.get(id), delta);
                if (plain(next) && next.id === id) items.set(id, next);
            }
            const order = Array.isArray(patch.order) ? patch.order : [];
            return [...new Set([...order, ...items.keys()])].filter(id => items.has(id)).map(id => items.get(id));
        }
        if (!plain(patch.fields)) return base;
        const merged = { ...base };
        for (const [key, value] of Object.entries(patch.fields)) {
            if (!validKey(key)) continue;
            if (value?.delete) delete merged[key];
            else merged[key] = apply(merged[key], value);
        }
        return merged;
    }

    function legacyNames(k) {
        return [...new Set([k.raw, k.name, k.name + '.jsonl'])].filter(Boolean);
    }

    const cardKey = card => 'card-profile:' + card;
    const chatKey = id => 'chat-profile:' + id;
    const appearanceKey = id => 'chat-avatars:' + id;

    return { globalKey, defaults, fileId, cardId, locator, identity, legacyNames, cardKey, chatKey, appearanceKey, apply, diff, equal };
})();
export { SGProfiles };
