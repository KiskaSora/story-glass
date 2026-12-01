function nameKey(value) {
 const s=String(value??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const map={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
 return /^[a-zа-яё][a-zа-яё '’.-]*$/u.test(s)?s.replace(/[а-яё]/gu,c=>map[c]).replace(/kh/g,'h').replace(/[’']/g,''):'';
}

export function uniqueTransliterated(name,entries) {
 const key=nameKey(name), cyr=/[а-яё]/iu.test(name);
 if(!key)return null;
 const ids=new Set();
 for(const [label,id] of entries) if(nameKey(label)===key&&/[а-яё]/iu.test(label)!==cyr)ids.add(id);
 return ids.size===1?ids.values().next().value:null;
}
