import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
await fs.mkdir(path.join(root, 'downloads'), {recursive: true});
for (const slug of ['martial-hero', 'evil-wizard-2', 'monsters-creatures-fantasy']) {
  const url = 'https://luizmelo.itch.io/' + slug;
  const page = await fetch(url);
  const cookie = page.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
  const html = await page.text();
  const csrf = html.match(/name="csrf_token" value="([^"]+)"/)[1];
  const result = await fetch(url+'/download_url', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded',cookie,Referer:url}, body: new URLSearchParams({csrf_token:csrf})});
  const data = await result.json();
  if (!data.url) throw Error(slug+' download page unavailable');
  const down = await fetch(data.url, {headers:{cookie}});
  const downHtml = await down.text();
  await fs.writeFile(path.join(root,'downloads',slug+'.html'),downHtml);
  const links = [...downHtml.matchAll(/data-upload_id="(\d+)"/g)].map(m=>m[1]);
  for (const id of new Set(links)) {
    const fileInfo = await fetch(url+'/file/'+id, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded',cookie,Referer:data.url},body:new URLSearchParams({csrf_token:csrf})});
    const info = await fileInfo.json();
    if (!info.url) throw Error(slug+' file download unavailable: '+fileInfo.status);
    const bin = await fetch(info.url);
    if(!bin.ok) throw Error('Download failed '+bin.status);
    const bytes = Buffer.from(await bin.arrayBuffer());
    await fs.writeFile(path.join(root,'downloads',slug+'-'+id+'.zip'),bytes);
    console.log(slug,id,bytes.length,'bytes');
  }
}
