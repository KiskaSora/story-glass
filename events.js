// Event tracker: stable IDs, latest status, no changes to historical messages.
export const eventStatuses = ['planned','active','done','cancelled'];
export const eventLabels = {planned:'Запланировано',active:'В процессе',done:'Завершено',cancelled:'Отменено'};
export function parseEvent(line) {
    const parts=String(line??'').split('|').map(s=>s.trim());
    if(parts.length<3||parts.length>4)return null;
    const [id,status,title,deadline='']=parts;
    if(!/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(id)||!eventStatuses.includes(status.toLowerCase())||!title)return null;
    return {id:id.toLowerCase(),status:status.toLowerCase(),title,deadline:deadline==='—'?'':deadline};
}
export function eventSnapshot(history) {
    const latest=new Map(),legacy=[];
    for(const entry of history){
        if(entry.kind!=='events')continue;
        const data=parseEvent(entry.text);
        if(!data){legacy.push(entry);continue;}
        const before=latest.get(data.id);
        // Keep an established deadline when a later update does not repeat it.
        if(!data.deadline&&before?.deadline)data.deadline=before.deadline;
        latest.set(data.id,{...data,i:entry.i});
    }
    const ordered=[...latest.values()].sort((a,b)=>b.i-a.i);
    return {active:ordered.filter(e=>e.status==='active'||e.status==='planned'),completed:ordered.filter(e=>e.status==='done'||e.status==='cancelled'),legacy:legacy.slice(-30).reverse()};
}
