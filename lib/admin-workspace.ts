export const workStates=[['todo','Pendientes'],['doing','En desarrollo'],['review','En revisión'],['done','Completadas']] as const;
export const noteColors=['neutral','amber','blue','green','rose'] as const;
export function taskStorage(status:unknown){
 if(typeof status!=='string'||!['todo','doing','review','done','archived'].includes(status))return null;
 return {status:status==='review'?'doing':status,inReview:status==='review'};
}
export function noteInput(b:Record<string,unknown>){
 const title=typeof b.title==='string'?b.title.trim():'';
 const body=typeof b.body==='string'?b.body.trim():null;
 if(title.length<2||title.length>150||body===null||body.length>5000||!noteColors.some(c=>c===b.color)||!['private','team'].includes(String(b.visibility))||typeof b.pinned!=='boolean')return null;
 return {title,body,color:String(b.color),visibility:String(b.visibility),pinned:b.pinned};
}
export const noteRevision=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0&&v<2147483647;
