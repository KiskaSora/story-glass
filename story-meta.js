import { storyDay } from './relationships.js';
export function readDayCount(value) {
    const s=String(value??'').trim();
    if(/^(?:—|–|-|не указано|неизвестно|unknown|not specified)$/i.test(s))return {days:null,approx:false};
    if(/^(?:сегодня|today)$/i.test(s))return {days:0,approx:false};
    const m=/^(?:(~|≈|около|примерно|about|approx\.?)\s*)?(\d{1,8})(?:\s*(?:дн\.?|день|дня|дней|day|days))?$/i.exec(s);
    return m?{days:Number(m[2]),approx:Boolean(m[1])}:undefined;
}
export function readWorldMeta(line,world) {
    const parts=String(line??'').split('|').map(s=>s.trim());
    const counters={}, labels={met:/^(?:знакомы|acquainted|known each other|known)\s*:\s*/i,together:/^(?:вместе|together)\s*:\s*/i};
    let name='',event,eventSpecified=false,recognized=false;
    for(const part of parts){
        let found=false;
        for(const [key,re] of Object.entries(labels))if(re.test(part)){
            recognized=true; found=true;
            const count=readDayCount(part.replace(re,''));
            if(count!==undefined)counters[key]=count;
            break;
        }
        if(found)continue;
        const re=/^(?:важное событие|important event|turning point)\s*:\s*/i;
        if(re.test(part)){
            recognized=true; eventSpecified=true;
            const value=part.replace(re,'').trim();
            const match=/^(.*),\s*((?:(?:~|≈|около|примерно|about|approx\.?)\s*)?\d{1,8}\s*(?:дн\.?|день|дня|дней|days?))\s*(?:назад|ago)$/i.exec(value);
            if(match&&match[1].trim()){
                const count=readDayCount(match[2]);
                if(count)event={title:match[1].trim(),...count,world};
            }else if(!/^(?:—|–|-|неизвестно|unknown)$/i.test(value)&&value)event={title:value,days:null,approx:false,world};
        }else if(!name&&!recognized)name=part;
    }
    return recognized?{name,counters,event,eventSpecified,world}:null;
}
export function anchorCounts(previous,counters,date) {
    const next={...previous,counts:{...previous?.counts}};
    for(const k of ['met','together'])if(Object.hasOwn(counters,k)){
        next.counts[k]={...counters[k],date};
        // Explicit absence of a relationship supersedes old milestones.
        if(k==='together'&&counters[k].days===null){
            delete next.together;delete next.engaged;delete next.married;
        }
    }
    return next;
}
export function elapsedCount(anchor,current) {
    if(!anchor||anchor.days===null||!Number.isFinite(anchor.days))return null;
    const start=storyDay(anchor.date),end=storyDay(current);
    if(start!==null&&end!==null&&end<start)return null;
    return {...anchor,days:anchor.days+(start!==null&&end!==null?end-start:0)};
}
export function dayWords(n) {
    return n+' '+(n%100>=11&&n%100<=14?'дней':n%10===1?'день':n%10>=2&&n%10<=4?'дня':'дней');
}
export function counterText(anchor,current) {
    const value=elapsedCount(anchor,current);
    return value?(value.approx?'≈ ':'')+dayWords(value.days):'—';
}
export function turningPointText(event,current) {
    if(!event)return '';
    const value=elapsedCount({...event,date:event.date},current);
    return value?(value.approx?'≈ ':'')+dayWords(value.days)+' назад':'дата неизвестна';
}
export function timelineInstruction(cfg) {
    const ru=cfg.promptLanguage!=='en', lines=[];
    if(!cfg.relationshipTimeline&&!cfg.modules.events)return lines;
    if(cfg.relationshipTimeline)lines.push(ru?
        'Внутри раздела сцены, сразу после даты/времени/погоды/места, ОБЯЗАТЕЛЬНО отдельная строка: Знакомы: N дн. | Вместе: N дн. или —. Для нескольких основных взрослых NPC используй отдельные строки «Имя NPC | Знакомы: N дн. | Вместе: N дн. или —», не смешивай пары.':'Inside the world section, directly after date/time/weather/location, REQUIRED separate line: Acquainted: N days | Together: N days or —. For multiple main adult NPCs write separate lines “NPC name | Acquainted: N days | Together: N days or —”. Never mix pairs.');
    if(cfg.modules.events)lines.push(ru?
        'В этом же разделе отдельная строка «Важное событие: краткое название последнего значимого сюжетного/романтического поворота, N дн. назад» или «Важное событие: —». Только ОДНО последнее важное событие: первый поцелуй, признание, предложение, свадьба, серьёзный перелом конфликта и т.п. Если важное событие случилось в этом ответе, поставь 0 дн. назад. Если нового нет, сохрани прежнее название и пересчитай срок только при смене сюжетной даты. Не создавай журнал, список действий, архив или дополнительные строки событий.':'In the same world section write a separate line “Important event: short name of the latest major plot/relationship turning point, N days ago” or “Important event: —”. Exactly ONE latest major event: first kiss, confession, proposal, wedding, decisive conflict turning point, etc. If it occurs in this reply use 0 days ago. If nothing major changes, retain the previous event and update its age only when the story date changes. Never produce a log, action list, archive or extra event entries.');
    lines.push(ru?
        'Инициализация с ПЕРВОГО сгенерированного ответа: прочитай карточку персонажа, описание мира, отношения, стартовую сцену и предысторию. Если знакомство/отношения начались до чата, учитывай уже прошедшие дни, годы и брак; не начинай счётчики с нуля только потому, что чат новый. Например, если знакомы около трёх лет, пиши «Знакомы: ~1095 дн.», если они уже женаты — «Вместе» не может автоматически быть —. Используй точное число при известной дате. Если карточка устанавливает давнее знакомство или существующую пару, но не указывает точный срок, выбери правдоподобный приблизительный сюжетный якорь (~N), согласованный с возрастом, предысторией, браком и другими фактами; сохраняй его дальше. Не выдавай приблизительную оценку за точную. Не сбрасывай уже существующий брак или отношения до —; — означает отсутствие отношений либо отсутствие установленных сведений, когда даже приблизительный якорь неуместен. Знакомы — от первой встречи; вместе — от явного начала отношений, не от симпатии, физической близости или первого сообщения. При расставании вместе —; при возобновлении считай от нового начала, если так установлено в сюжете. Продолжай предыдущие значения; они меняются только при смене сюжетной даты или новом установленном якоре. Метаданные невидимы персонажам. Не вставляй их в повествование без естественной причины.':
        'Initialize on the FIRST generated reply: read the character card, world description, relationship history, opening scene and backstory. If the characters met or formed a relationship before the chat, include elapsed days, years and marriage; never reset counters simply because the chat is new. For example, about three years of acquaintance means “Acquainted: ~1095 days”; already married characters must not automatically have Together: —. Use exact counts for known dates. If the card establishes a longstanding acquaintance or existing couple without specifying the duration, choose a plausible approximate fictional anchor (~N), consistent with age, backstory, marriage and other facts, and keep it consistent thereafter. Never present an estimate as exact. Do not reset an established relationship or marriage to —; use — for absent relationships or unavailable information when even an approximate anchor would be inappropriate. Acquaintance starts at first meeting; Together starts at explicit relationship formation, not affinity, physical intimacy or the first message. On breakup use —; on reconciliation count from the new start if established. Retain prior values, updating only when the story date changes or a new anchor is established. Metadata is invisible to characters; mention it in prose only when naturally relevant.');
    return lines;
}
