import {niceDate,type Item} from './portal-shared';
// Only valid all-day dates and client-visible records. User exports their own calendar.
const escapeText=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
export function projectCalendar(items:Item[],now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Lucber Digital//Calendario de proyecto//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const item of items){
  if(item.visible===false||!item.due_on||niceDate(item.due_on)==='Sin fecha'||!/^\d{1,18}$/.test(item.id))continue;
  const date=item.due_on.slice(0,10).replace(/-/g,'');
  lines.push('BEGIN:VEVENT','UID:lucber-'+item.id+'@lucberdigital.com','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+date,'SUMMARY:'+escapeText(item.title),'DESCRIPTION:'+escapeText('Entrega informada por Lucber Digital. Consultá el portal para ver cambios.'),'END:VEVENT');
 }
 return lines.concat('END:VCALENDAR','').join('\r\n');
}
