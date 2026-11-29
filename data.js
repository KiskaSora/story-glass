import { SGFiles } from './files.js';

const SGData = (() => {
    function refs(values) {
        const files = new Map();
        function visit(value) {
            if (!value || typeof value !== 'object') return;
            const ref = SGFiles.reference(value);
            if (ref) {
                const entry = files.get(ref.hash);
                if (entry) entry.count++;
                else files.set(ref.hash, { ref, count: 1 });
            }
            for (const child of Object.values(value)) visit(child);
        }
        visit(values);
        return files;
    }

    function stable(value) {
        if (Array.isArray(value)) return value.map(stable);
        if (!value || typeof value !== 'object') return value;
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
    }

    function duplicates(values) {
        const grouped = new Map();
        for (const [key, value] of Object.entries(values)) {
            if (!/^(profile:|card-profile:|chat-profile:)/.test(key) || !value || typeof value !== 'object') continue;
            let body;
            if (value.overrides) {
                if (!Object.keys(value.overrides).length) continue;
                body = { parent: value.parent, overrides: value.overrides };
            } else {
                const { scope, ...data } = value;
                body = data;
            }
            const signature = JSON.stringify(stable(body));
            const matches = grouped.get(signature) ?? [];
            matches.push(key);
            grouped.set(signature, matches);
        }
        return [...grouped.values()].filter(group => group.length > 1);
    }

    const size = value => new TextEncoder().encode(JSON.stringify(value)).length;
    const safeKey = key => typeof key === 'string' && key.length <= 2500
        && /^(global:(?:characters|defaults)$|card-profile:|chat-profile:|chat-avatars:|locator:(?:card|chat):|profile:|scope:|default-scope:)/.test(key);

    function validateBackup(data) {
        if (data?.format !== 'storyglass-storage' || data.version !== 1 || !data.entries
            || typeof data.entries !== 'object' || Array.isArray(data.entries)) throw new Error('Это не резервная копия хранилища Story Glass.');
        const entries = Object.entries(data.entries);
        const legacy = Object.entries(data.legacy ?? {});
        const local = Object.entries(data.legacyLocal ?? {});
        if (entries.length > 10000 || legacy.length > 5000 || entries.some(([key]) => !safeKey(key))
            || local.length > 5000 || [...legacy, ...local].some(([key]) => !safeKey(key) || !/^(profile:|scope:|default-scope:)/.test(key))) {
            throw new Error('В резервной копии есть неподдерживаемые записи.');
        }
        return { entries, legacy, local };
    }

    return { refs, duplicates, size, validateBackup };
})();
export { SGData };
