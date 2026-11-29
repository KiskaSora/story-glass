const SGGroups = (() => {
    const displays = { main: 'Основная панель', group: 'Участник группы', scene: 'Только сцена', hidden: 'Скрыт' };
    const order = value => Math.max(-9999, Math.min(9999, Math.trunc(Number(value) || 0)));
    const string = (value, length = 100) => typeof value === 'string' ? value.trim().slice(0, length) : '';
    const sorted = list => [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const display = person => person?.display ?? (person?.pin || person?.role === 'main' ? 'main' : 'scene');

    function validate(source, people) {
        const groups = new Map(), ids = new Set(people.map(person => person.id));
        const leaders = new Set();
        for (const row of Array.isArray(source) ? source.slice(0, 100) : []) {
            const id = string(row?.id), title = string(row?.title, 80);
            if (!id || !title || groups.has(id)) continue;
            const leaderId = ids.has(row.leaderId) && !leaders.has(row.leaderId) ? row.leaderId : '';
            if (leaderId) leaders.add(leaderId);
            groups.set(id, { id, title, leaderId, parentId: string(row.parentId), order: order(row.order), shortcut: row.shortcut === true });
        }
        for (const group of groups.values()) {
            const visited = new Set([group.id]);
            for (let id = group.parentId; id; id = groups.get(id)?.parentId) {
                if (visited.has(id) || !groups.has(id)) {
                    group.parentId = '';
                    break;
                }
                visited.add(id);
            }
        }
        for (const person of people) {
            if (!groups.has(person.groupId)) person.groupId = '';
        }
        return sorted(groups.values());
    }

    function legacy(people, normalize) {
        const families = [
            ['Сукуна', 'SU', [['Чосо','CH'], ['Юдзи','YU']]],
            ['Сатору', 'GO', [['Нобара','NO']]],
            ['Сугуру', 'GE', [['Махито','MA']]],
            ['Тодзи', 'TO', [['Мегуми','ME']]],
            ['Сора', 'SO', [['Хару','HA']]],
        ];
        const current = people.map(person => ({ ...person, display: person.display === 'hidden' ? 'hidden' : 'scene', groupId: '' }));
        const groups = [];
        const match = (name, code) => current.find(person => normalize(person.name) === normalize(name)
            || normalize(person.id) === normalize(code) || person.aliases.some(alias => normalize(alias) === normalize(name)));
        for (const [position, [name, code, children]] of families.entries()) {
            let head = match(name, code);
            const groupId = 'legacy-' + code;
            if (!head) {
                head = { id: 'legacy-person-' + code, name, aliases: [code], role: code === 'SO' ? 'player' : 'main' };
                current.push(head);
            }
            Object.assign(head, { display: code === 'SO' ? 'group' : 'main', groupId: code === 'SO' ? groupId : '', order: code === 'SO' ? 0 : position, pin: code !== 'SO' });
            groups.push({ id: groupId, title: code === 'SO' ? 'Семья' : name, parentId: '', leaderId: head.id, order: position, shortcut: code === 'SO' });
            for (const [index, [childName, childCode]] of children.entries()) {
                let child = match(childName, childCode);
                if (!child) {
                    child = { id: 'legacy-person-' + childCode, name: childName, aliases: [childCode], role: 'child' };
                    current.push(child);
                }
                Object.assign(child, { display: 'group', groupId, order: index + 1, pin: false });
            }
        }
        return { profiles: current, groups };
    }

    return { displays, display, order, sorted, validate, legacy };
})();
export { SGGroups };
