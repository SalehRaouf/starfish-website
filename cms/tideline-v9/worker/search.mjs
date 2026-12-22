// Only the configured production origin and published records are indexable.
async function searchResponse(request,env,shell){
 const u=new URL(request.url),path=u.pathname,lang=u.searchParams.get('lang')==='ar'?'ar':'en';
 const settings=env.PUBLIC_SITE_URL?.replace(/\/+$/,'');
 const permitted=settings===u.origin&&u.protocol==='https:'&&!u.searchParams.has('preview');
 const S=globalThis.SFSearch;
 const send=(data,type,ok,status=200)=>new Response(request.method==='HEAD'?null:data,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',...(!ok?{'X-Robots-Tag':'noindex, nofollow'}:{})}});
 let live;
 try{
  const row=await env.DB?.prepare('SELECT live FROM site_content WHERE id=1').first();
  if(row?.live)live=JSON.parse(row.live)
 }catch{return send('Temporarily unavailable','text/plain',false,503)}
 const publicSite=permitted&&!!live;
 if(path==='/robots.txt')return send(publicSite?'User-agent: *\nAllow: /\nSitemap: '+u.origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n','text/plain',publicSite);
 if(path==='/sitemap.xml'){
  if(!publicSite)return send('Not published','text/plain',false,404);
  const entries=S.pages(live).flatMap(p=>['en','ar'].map(l=>S.meta(live,p,l,u.origin))).filter(m=>m.valid);
  return send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.map(m=>'<url><loc>'+S.esc(m.url)+'</loc></url>').join('')+'</urlset>','application/xml',true)
 }
 const noIndex=()=>send(shell.replace('<head>','<head><meta name="robots" content="noindex,nofollow">'),'text/html',false);
 if(!live||u.searchParams.has('preview')||/^\/(?:checkout|destinations|index\.html)(?:\/|$)/.test(path))return noIndex();
 const m=S.meta(live,path,lang,publicSite?u.origin:'');
 if(!m.valid)return send('Not found','text/plain',false,404);
 let html=shell.replace('<html lang="en">','<html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'">')
  .replace(/<title>[^<]*<\/title>\s*<meta name="description"[^>]*>\s*<meta property="og:type"[^>]*>/,()=>'<title>'+S.esc(m.title)+'</title>'+S.tags(m,publicSite)+(publicSite?'<meta name="sf-public" content="1">':'<meta name="robots" content="noindex,nofollow">'));
 const links=S.pages(live).filter(p=>p!==m.path&&(!p.startsWith('/products/')||['/','/trips'].includes(m.path))&&(!p.startsWith('/blog/')||m.path==='/blog')).map(p=>S.meta(live,p,lang,u.origin)).filter(v=>v.valid);
 const text='<article class="wrap"><h1>'+S.esc(m.name)+'</h1><p>'+S.esc(m.desc)+'</p><ul>'+links.map(v=>'<li><a href="'+S.esc(S.route(v.path,lang))+'">'+S.esc(v.name)+'</a></li>').join('')+'</ul></article>';
 return send(html.replace('<div class="boot" aria-busy="true"></div>',()=>text),'text/html',publicSite)
}

