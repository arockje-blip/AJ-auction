// pure helpers for tools/fetch-photos.mjs (tested with fixtures in tests/photos.test.mjs; the network part is NOT tested)
export const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// accept a wikipedia page only if its title IS the player (optionally "(cricketer)") and it is about cricket. anything else goes to the human review list.
export function pickPage(name,pages){
  const n=norm(name);
  return (pages||[]).find(p=>{ const t=norm(String(p.title||'').replace(/\s*\((?:[a-z ]*cricketer(?:, born [0-9]{4})?|[a-z ]*cricket)\)\s*$/i,''));
    return t===n&&/cricket/i.test(`${p.description||''} ${p.extract||''}`)&&p.pageimage&&p.thumbnail&&p.thumbnail.source; })||null;
}
// only freely reusable images: CC BY / CC BY-SA / CC0 / public domain. "fair use", "non-free", NC and ND are refused.
export function freeLicense(short){
  const s=String(short||'').trim(); if(!s||/non-?free|fair use|\bNC\b|\bND\b|-NC|-ND/i.test(s)) return false;
  return /^(CC BY(-SA)? [0-9.]+|CC BY(-SA)?|CC0|Public domain|PD|GODL-India)/i.test(s);
}
export const stripHtml=h=>String(h||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/\s+/g,' ').trim();
export const csvCell=v=>`"${String(v??'').replace(/"/g,'""')}"`;
export const creditLine=(r)=>[r.slug,r.title,r.file,r.license,r.author,r.pageUrl,r.fileUrl].map(csvCell).join(',');
