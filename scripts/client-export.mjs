// npm run check:launch first. Export into a clean copy of the client Next.js project.
import { readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,readdirSync } from 'node:fs';
import { resolve,dirname,relative,join } from 'node:path';
import { createRequire } from 'node:module';
const root=resolve(process.argv[2] || '.');
const read=p=>readFileSync(p,'utf8');
const cfg=join(root,'next.config.js');
if (!existsSync(join(root,'app/api/chat/route.ts')) || !existsSync(join(root,'app/pay/page.tsx'))) throw Error('Specify the original Next.js project directory');
const next=read(cfg);
const pages=JSON.parse(read('dist/search-index.json')).map(x=>x.path);
if (pages.length!==202 || pages.some(p=>!/^\/[a-z0-9/-]*$/.test(p)||/^\/(api|cab-admin|duties|pay)(\/|$)/.test(p))) throw Error('Review public route list before exporting');
const copy=(src,file)=>{
 const dest=join(root,'public',file);
 mkdirSync(dirname(dest),{recursive:true});
 copyFileSync(src,dest);
};
function assets(dir){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const src=join(dir,entry.name);
  if(entry.isDirectory()){assets(src);continue;}
  const file=relative('dist',src);
  if(file.endsWith('.html')||['sitemap.xml','robots.txt','index.md'].includes(file)) continue;
  const old=join(root,'public',file);
  if(existsSync(old)&&!readFileSync(src).equals(readFileSync(old))&&!['search-index.json'].includes(file)&&!file.startsWith('img/')&&!file.startsWith('media/'))throw Error('Original asset differs: '+file);
  copy(src,file);
 }
}
assets('dist');
const routes=pages.map(source=>{
 const destination='/design-pages'+(source==='/'?'/home':source)+'.html';
 copy('dist'+source+'/index.html',destination);
 return {source,destination};
});
copy('dist/sitemap.xml','design-pages/sitemap.xml');
routes.push({source:'/sitemap.xml',destination:'/design-pages/sitemap.xml'});
const proxy=read(join(root,'proxy.ts'));
const original=createRequire(import.meta.url)(cfg);
const existing=(await original.redirects()).filter(r=>!next.includes('design-routes.json') || !createRequire(import.meta.url)(join(root,'design-routes.json')).redirects.some(old=>old.source===r.source));
const redirects=JSON.parse(read('vercel.json')).redirects.filter(r=>!r.source.includes(':')&&!existing.some(x=>x.source===r.source)&&!proxy.includes("'"+r.source+"':"));
writeFileSync(join(root,'design-routes.json'),JSON.stringify({routes,redirects},null,2)+'\n');
if(!next.includes('design-routes.json')){
 if(next.includes('async rewrites')||!next.includes('async redirects() {'))throw Error('Review existing Next routing');
 writeFileSync(cfg,next.replace('const nextConfig = {',`const design = require('./design-routes.json');
const nextConfig = {
  turbopack: { root: __dirname },
  async rewrites() {
    return { beforeFiles: design.routes, afterFiles: [], fallback: [] };
  },`).replace('async redirects() {\n    return [',`async redirects() {
    return [
      ...design.redirects,
      ...design.routes.map(({source, destination}) => ({source: destination, destination: source, permanent: true})),`));
}
console.log('Public pages:',pages.length,'added redirects:',redirects.length);
