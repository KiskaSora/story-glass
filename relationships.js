import { uniqueTransliterated } from './names.js';
export const milestones = ['met','together','engaged','married'];
export const labels = {met:'Знакомы',together:'Вместе',engaged:'Помолвлены',married:'В браке'};
export function storyDay(value) {
    const m = /^(\d{2})\.(\d{2})\.(\d{4})(?:\s|$)/.exec(String(value ?? '').trim());
    if (!m) return null;
    const [,d,mth,y] = m.map(Number);
    const date = new Date(0);
    date.setUTCFullYear(y,mth-1,d); date.setUTCHours(0,0,0,0);
    return y > 0 && date.getUTCFullYear()===y && date.getUTCMonth()===mth-1 && date.getUTCDate()===d ? date.getTime()/86400000 : null;
}
export function eventLine(value) {
    const [name,kind,date,...rest] = String(value).split('|').map(v=>v.trim());
    if (rest.length || !name || ![...milestones,'breakup','unengaged','divorced'].includes(kind) || !/^\d{2}\.\d{2}\.\d{4}$/.test(date) || storyDay(date)===null) return null;
    return {name,kind,date};
}
export function advanceTimeline(previous,event) {
    const next={...previous};
    const day=storyDay(event.date);
    if(day===null)return next;
    if(event.kind==='breakup'){delete next.together;delete next.engaged;delete next.married;}
    else if(event.kind==='unengaged')delete next.engaged;
    else if(event.kind==='divorced'){delete next.married;delete next.engaged;delete next.together;}
    else if(milestones.includes(event.kind) && !next[event.kind])next[event.kind]=event.date;
    return next;
}
export function duration(from,to) {
    const start=storyDay(from), end=storyDay(to);
    if(start===null||end===null||end<start)return '';
    const n=end-start;
    if(n===0)return 'сегодня';
    const word=(v)=>v%100>=11&&v%100<=14?'дней':v%10===1?'день':v%10>=2&&v%10<=4?'дня':'дней';
    return n+' '+word(n);
}
export function loveData(c) {
    const settings=c?.extensionSettings?.['love-score'];
    const id=c?.chatId ?? c?.chat_metadata?.chat_id;
    if (!settings || settings.isEnabled===false || id==null || !Object.hasOwn(settings.chatLoveData??{},id)) return null;
    const data=settings.chatLoveData[id];
    return data&&typeof data==='object'?data:null;
}
export const isAffinity=m=>m?.id==='affinity'||/^(симпатия|affection|affinity)$/i.test(m?.name??'');
const normalize=v=>String(v??'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
export function loveScore(c,p,data) {
    if(!data||!p||p.role==='child'||p.role==='player')return null;
    const names=[p.name,...(p.aliases??[])].map(normalize).filter(Boolean);
    const same=(name)=>names.includes(normalize(name));
    const avatar=p.avatarBinding?.kind==='card'?p.avatarBinding.id:'';
    const npcs=Array.isArray(data.groupNpcs)?data.groupNpcs.filter(Boolean):[];
    const native=c?.characters?.[c.characterId];
    const own=!c?.groupId&&(avatar&&avatar===native?.avatar || same(native?.name??c?.name2) || names.some(n=>uniqueTransliterated(n,[[normalize(native?.name??c?.name2),'main']])==='main'));
    let found;
    if(own)found=data;
    else {
        const exact=npcs.filter(n=>avatar&&n.avatar===avatar);
        const byName=npcs.filter(n=>same(n.name)||same(n.nameEn));
        const pool=exact.length?exact:byName;
        if(pool.length===1)found=pool[0];
        else if(!pool.length){
            const entries=npcs.flatMap((n,i)=>[[normalize(n.name),i],[normalize(n.nameEn),i]]);
            const ids=new Set(names.map(n=>uniqueTransliterated(n,entries)).filter(i=>i!==null));
            if(ids.size===1)found=npcs[[...ids][0]];
        }
    }
    const value=found?.score;
    if(typeof value!=='number'||!Number.isFinite(value))return null;
    const max=Number(found.maxScore??data.maxScore);
    return {value,min:-100,max:Number.isFinite(max)&&max>0?max:100};
}
