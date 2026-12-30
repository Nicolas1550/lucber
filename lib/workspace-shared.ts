export const FILE_LIMIT = 3*1024*1024;
export const PROJECT_FILE_LIMIT = 25*1024*1024;
export const TOTAL_FILE_LIMIT = 100*1024*1024;
export const FILE_ACCEPT = '.pdf,.docx,.xlsx,.jpg,.jpeg,.png,.webp';
export type SharedFile={id:string;project_id:string;title:string;filename:string;mime_type:string;size_bytes:number;visible:boolean;created_at:string};
export type ProjectMessage={id:string;project_id:string;sender_role:'admin'|'client';sender_name:string;body:string;created_at:string;read_at:string|null};
export type Unreads=Record<string,number>;
export function fileSize(size:number){return size===0?'0 KB':size>=1024*1024?(size/(1024*1024)).toLocaleString('es-AR',{maximumFractionDigits:1})+' MB':Math.max(1,Math.ceil(size/1024))+' KB';}
export function messageTime(v:string){return new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Argentina/Buenos_Aires'}).format(new Date(v));}
