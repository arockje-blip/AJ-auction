import test from 'node:test'; import assert from 'node:assert/strict';
import {slug,norm,pickPage,freeLicense,stripHtml,creditLine} from '../tools/photo-fetch-lib.mjs';
const pg=(title,description,extra={})=>({title,description,extract:'',pageimage:'X.jpg',thumbnail:{source:'https://x/t.jpg'},...extra});
test('slug matches the app',()=>{ assert.equal(slug('Virat Kohli'),'virat-kohli'); assert.equal(slug("Shaun O'Brien Jr."),'shaun-o-brien-jr'); });
test('norm ignores case and diacritics',()=>assert.equal(norm('Rémy  Ö-Test'),'remy o test'));
test('page must be the exact name and about cricket, with an image',()=>{
  assert.equal(pickPage('Virat Kohli',[pg('Virat Kohli (film)','Indian film'),pg('Virat Kohli','Indian cricketer')]).title,'Virat Kohli');
  assert.equal(pickPage('Sam Curran',[pg('Sam Curran (cricketer)','English cricketer')]).title,'Sam Curran (cricketer)');
  assert.equal(pickPage('Sam Curran',[pg('Tom Curran','English cricketer')]),null);                       // different person
  assert.equal(pickPage('Sam Curran',[pg('Sam Curran','American footballer')]),null);                    // not cricket
  assert.equal(pickPage('Sam Curran',[pg('Sam Curran','cricketer',{thumbnail:undefined})]),null);        // no image
  assert.equal(pickPage('Sam Curran',[]),null); });
test('only free licences',()=>{ for(const l of ['CC BY 2.0','CC BY-SA 4.0','CC BY-SA 3.0','CC0','Public domain','CC BY 4.0']) assert.ok(freeLicense(l),l);
  for(const l of ['','Fair use','CC BY-NC 2.0','CC BY-ND 2.0','Non-free promotional','All rights reserved',undefined]) assert.ok(!freeLicense(l),String(l)); });
test('credits csv line is quoted',()=>{ assert.equal(stripHtml('<a href="x">A &amp; B</a>'),'A & B'); assert.match(creditLine({slug:'a',title:'A "B"',file:'f.jpg',license:'CC BY 2.0',author:'X, Y',pageUrl:'u',fileUrl:'v'}),/^"a","A ""B""","f\.jpg","CC BY 2\.0","X, Y","u","v"$/); });
