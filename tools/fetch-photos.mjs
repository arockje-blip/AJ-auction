// downloads FREELY LICENSED player photos (wikipedia/wikimedia commons) into photos/<slug>.jpg and records credits.
//   node tools/fetch-photos.mjs --dry --limit 5      (see what it would do, writes nothing)
//   node tools/fetch-photos.mjs --limit 50           (download the first 50 players that have no photo yet)
//   node tools/fetch-photos.mjs --only "Virat Kohli"
// needs node 18+ and internet. set WIKI_CONTACT to your email (wikimedia asks for a contact in the user agent).
// rules: exact name match only, jpeg only, CC BY / CC BY-SA / CC0 / public domain only. everything else is written to photos/unmatched.csv for a human.
// existing photos are never overwritten. UNTESTED against the live API (the sandbox it was written in had no internet).
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {slug,pickPage,freeLicense,stripHtml,csvCell,creditLine} from './photo-fetch-lib.mjs';
const arg=(k,d)=>{ const i=process.argv.indexOf('--'+k); return i<0?d:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true); };
const dry=!!arg('dry',false), limit=+arg('limit',Infinity)||Infinity, only=arg('only',null), root=fileURLToPath(new URL('..',import.meta.url));   // works on windows and with spaces in the folder name
const UA=`ipl-auction-photo-fetch/1.0 (educational project; ${process.env.WIKI_CONTACT||'set WIKI_CONTACT=you@example.com'})`, wait=ms=>new Promise(r=>setTimeout(r,ms));
const api=async(host,params)=>{ const u=new URL(`https://${host}/w/api.php`); Object.entries({format:'json',formatversion:'2',...params}).forEach(([k,v])=>u.searchParams.set(k,v)); const r=await fetch(u,{headers:{'user-agent':UA}}); if(!r.ok) throw new Error(host+' '+r.status); return r.json(); };
const rows=fs.readFileSync(path.join(root,'players-all.csv'),'utf8').trim().split(/\r?\n/), h=rows[0].split(','), ni=h.indexOf('name'), names=rows.slice(1).map(r=>r.split(',')[ni]).filter(Boolean);
fs.mkdirSync(path.join(root,'photos'),{recursive:true});
const creditsFile=path.join(root,'photos','CREDITS.csv'), unmatchedFile=path.join(root,'photos','unmatched.csv');
if(!dry&&!fs.existsSync(creditsFile)) fs.writeFileSync(creditsFile,'slug,wikipedia page,commons file,license,author,page url,file url\n');
if(!dry&&!fs.existsSync(unmatchedFile)) fs.writeFileSync(unmatchedFile,'name,reason\n');
let done=0,got=0;
for(const name of names){
  if(only&&name.toLowerCase()!==String(only).toLowerCase()) continue; const s=slug(name), out=path.join(root,'photos',s+'.jpg');
  if(fs.existsSync(out)) continue; if(done>=limit) break; done++;
  const miss=reason=>{ console.log('  skip:',reason); if(!dry) fs.appendFileSync(unmatchedFile,`${csvCell(name)},${csvCell(reason)}\n`); };
  try{
    console.log(name);
    const q=await api('en.wikipedia.org',{action:'query',generator:'search',gsrsearch:name+' cricketer',gsrlimit:'5',prop:'pageimages|description|extracts',exintro:'1',explaintext:'1',exlimit:'5',piprop:'name|thumbnail',pithumbsize:'400'});
    const page=pickPage(name,q.query&&q.query.pages); if(!page){ miss('no wikipedia page with exactly this name and a cricket description, or the page has no image'); await wait(300); continue; }
    const c=await api('commons.wikimedia.org',{action:'query',titles:'File:'+page.pageimage,prop:'imageinfo',iiprop:'extmetadata|url',iiurlwidth:'400'});
    const info=c.query&&c.query.pages&&c.query.pages[0]&&c.query.pages[0].imageinfo&&c.query.pages[0].imageinfo[0];
    if(!info){ miss('image is not on commons (probably non-free): '+page.pageimage); await wait(300); continue; }
    const m=info.extmetadata||{}, lic=m.LicenseShortName&&m.LicenseShortName.value; if(!freeLicense(lic)){ miss('licence not free enough: '+(lic||'unknown')); await wait(300); continue; }
    const url=info.thumburl||info.url; if(dry){ console.log('  would download',url,'|',lic); got++; await wait(300); continue; }
    const r=await fetch(url,{headers:{'user-agent':UA}}); if(!r.ok||!/image\//i.test(r.headers.get('content-type')||'')){ miss('not a jpeg or download failed ('+r.status+')'); await wait(300); continue; }
    fs.writeFileSync(out,Buffer.from(await r.arrayBuffer()));
    fs.appendFileSync(creditsFile,creditLine({slug:s,title:page.title,file:page.pageimage,license:lic,author:stripHtml(m.Artist&&m.Artist.value),pageUrl:'https://en.wikipedia.org/wiki/'+encodeURIComponent(page.title.replace(/ /g,'_')),fileUrl:info.descriptionurl||url})+'\n');
    got++; console.log('  saved',out,'|',lic);
  }catch(e){ miss('error: '+e.message); }
  await wait(300);
}
console.log(`\nchecked ${done}, ${dry?'would save':'saved'} ${got}. credits: photos/CREDITS.csv, needs a human: photos/unmatched.csv`);
