export const stateKinds = ['inventory','money','health'];
export function stateLine(line) {
    const i=String(line).indexOf('|');
    if(i<1)return null;
    const owner=line.slice(0,i).trim(), value=line.slice(i+1).trim();
    if(!owner||!value)return null;
    return {owner,value};
}
export function extraInstructions(cfg) {
    const ru=cfg.promptLanguage!=='en', m=cfg.modules, s=cfg.sections;
    const descriptions={
        thoughts:ru?'Имя NPC | Краткие внутренние мысли персонажа в рамках текущей сцены. Только вымышленные мысли NPC, не рассуждения модели и не мысли {{user}}. ОБЯЗАТЕЛЬНО добавляй этот раздел после каждого сюжетного ответа, если в сцене есть хотя бы один NPC. По одной содержательной строке для каждого присутствующего главного NPC; если главных нет — для значимых присутствующих NPC. Не заменяй эмоциями из визуального раздела. Только при отсутствии NPC можно пропустить.':'NPC name | Brief fictional in-character thoughts in the current scene. Never model reasoning or {{user}} thoughts. REQUIRED on every narrative reply with an NPC present: one substantive line for every present main NPC, or relevant NPCs when no main NPC is present. Do not substitute visible emotions. Omit only if no NPC is present.',
        events:ru?'Новые, изменённые или завершённые события, планы и приглашения; укажи статус, участников и известную дату, если есть. Не повторяй неизменившиеся события.':'New, changed or completed events, plans and invitations; include status, participants and established date if known. Omit unchanged events.',
        chat:ru?'Отправитель → получатель | Текст нового сообщения или содержание звонка. Только реально произошедшие в сюжете сообщения и звонки.':'Sender → recipient | Text of a new message or summary of a call. Only actual in-story communications.',
        inventory:ru?'Владелец | Полный известный текущий инвентарь владельца после изменений: предметы, количество, состояние. При первом появлении или изменении укажи весь известный остаток, не только прибавление/убыль. Если ничего не осталось, напиши «пусто». Не выдумывай неизвестное.':'Owner | Complete known current inventory after changes: items, counts, condition. On first establishment or change, give the full known remaining inventory, not just deltas. Use "empty" when confirmed empty; never invent unknown items.',
        money:ru?'Владелец | Известный текущий остаток по каждой валюте; отдельно факт расхода/дохода, если уместно. При первом установлении или изменении указывай остаток, не выдумывай неизвестный баланс или валюту; если остаток неизвестен, явно напиши это.':'Owner | Known current balances by currency; optionally note the transaction separately. On first establishment or change include the balance. Never invent balances or currency; explicitly say when unknown.',
        health:ru?'Имя | Текущее известное состояние здоровья: травмы, симптомы, лечение, ограничения, выздоровление. При первом установлении или изменении укажи полное актуальное состояние, а не только изменение. Не придумывай диагнозы.':'Name | Complete known current health state: injuries, symptoms, treatment, limitations and recovery. On first establishment or change include the full current state, not just the change. Do not invent diagnoses.'
    };
    return Object.entries(descriptions).filter(([k])=>m[k]).map(([k,v])=>'['+s[k]+'] '+v);
}
