"""Build two local review files with no live requests or provider scripts."""
from pathlib import Path
import base64,json,re,hashlib,sys
if '--standard' not in sys.argv and '--resources' not in sys.argv:sys.argv.append('--resources')
root=Path('client')
data=json.loads((root/'review-data.json').read_text())
assets={'/'+p.relative_to(root).as_posix():'data:image/'+p.suffix[1:]+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'assets').rglob('*') if p.is_file()}
if '--resources' in sys.argv:
 for obj in data['/api/admin/content']['content']['collections']['experiences']:
  obj['booking']='inquiry'
def page(cms,private=False):
 s=(root/('cms.html' if cms else 'index.html')).read_text()
 s=re.sub('<link rel="icon"[^>]+>','',s)
 if cms or private:
  scripts=['capacity','inventory-store']+(['resources-admin','product-desk','planning','reader','workspace','pdf-runtime'] if cms else ['resources-site'])
  if not cms and '--resources' in sys.argv:scripts=['capacity','inventory-store','resources-site','online-demo']
  s=s.replace('</head>','<link rel="stylesheet" href="/resources.css"></head>')
  s=s.replace('</body>',''.join('<script src="/'+k+'.js"></script>' for k in scripts)+'</body>')
 s=re.sub('<link rel="stylesheet" href="/(.*?)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',s)
 if cms:s=s.replace('href="/"','href="?site=1"')
 else:
  s=s.replace('/cms.html','?cms=1')
  s=re.sub('<script defer src="/tracking.js"></script>','',s)
  s=s.replace('<script defer src="/app.js"></script>','').replace('</body>','<script src="/app.js"></script></body>')
 def embed(m):
  k=m[1]
  if k=='pdf-runtime.js':
   src='globalThis.sfLoadPDF=async function(){if(globalThis.pdfjsLib)return globalThis.pdfjsLib;if(!Uint8Array.prototype.toHex)Object.defineProperty(Uint8Array.prototype,"toHex",{configurable:true,value:function(){return Array.from(this,x=>x.toString(16).padStart(2,"0")).join("")}});'
   for name in ['pdf.worker','pdf']:
    lib=Path('vendor/'+name+'.min.mjs').read_text().rsplit('export{',1)[0].replace('import.meta.url','globalThis.location.href')
    src+='await (async()=>{'+lib+'\n})();'
   return '<script>'+src+'return globalThis.pdfjsLib}</script>'
  js=(root/k).read_text()
  if k=='inventory-store.js' and '--resources' in sys.argv:
   js=js.replace("local=location.protocol==='file:'","local=true")
  if k=='review.js':
   js=js[js.index('window.OC_BASE'):]
   js=js.replace("nativeFetch('/review-data.json').then(r=>r.json())",'Promise.resolve(offlineFixtures)').replace('starfish-tideline-review-5','starfish-products-demo-2' if '--resources' in sys.argv else 'starfish-client-review-6')
  if k=='admin.js':
   js=js.replace('href="/" target="_blank"','href="?site=1" target="_blank"').replace("const url='/?preview=1'","const url='?site=1&preview=1'")
   js=js.replace('<a href="/login" target="_top" data-logout>Sign out</a>','')
  if k=='app.js':
   js=re.sub('PATH=\\(\\)=>\\{const p=location.pathname;.*?\\};',"PATH=()=>location.hash.startsWith('#/')?location.hash.slice(1).split('#')[0]:'/' ;",js)
   js=js.replace("if(location.hash.startsWith('#/')&&!","if(false&&!").replace("BASE+path+(preview&&!path.includes('?')?'?preview=1':'')","'#'+path")
   js=js.replace("BASE+u.pathname+location.search+u.hash","u.hash").replace("BASE+u.pathname+(preview?'?preview=1':u.search)+u.hash","u.pathname==='/'?(u.hash||'#/'):'#'+u.pathname+u.hash")
   js=js.replace("const h=path==='/'?dec(location.hash||''):", "const h=path==='/'?dec(location.hash||''):")
   js=js.replace("location.hash==='#book'","location.hash.endsWith('#book')")
   js=js.replace("const params=new URLSearchParams(location.search),preview=params.has('preview');","const params=new URLSearchParams(location.search),preview=window.sfDashboard&&params.has('preview');")
   js=js.replace("ml('Thank you. Your enquiry is saved. Our team can reply by ','شكراً، تم استلام طلبك. وسيلة الرد المختارة هي ')","ml('Preview only · Saved in this browser. Preferred channel · ','معاينة فقط · تم الحفظ محليًا. وسيلة التواصل · ')").replace('Request received. Your trip is pending confirmation. Reference ','Demo only · No booking was sent. Reference ').replace('تم استلام الطلب وهو بانتظار التأكيد. رقم الطلب ','معاينة فقط · لم يتم إرسال حجز. رقم الطلب ')
  return '<script>'+js.replace('</script','<\\/script')+'</script>'
 return re.sub('<script src="/(.*?)"></script>',embed,s)
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
# Allow the generated bootstrap and the exact inline scripts in its selected view.
def protected_page(code,views):
 scripts={script for doc in [code,*views] for script in re.findall(r'<script>(.*?)</script>',doc,re.S)}
 hashes=' '.join(sorted("'sha256-"+base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()+"'" for script in scripts))
 policy=("default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; "
         "script-src "+hashes+"; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
         "font-src 'self' data: https://fonts.gstatic.com; img-src 'self' blob: data: https:; media-src 'self' blob: data: https:; "
         "connect-src 'self' https://starfish-cms-review.onrender.com")
 return code.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">',1)
public_site=page(False,'example' if '--resources' in sys.argv else False)
private_site=page(False,True)
admin=page(True)
for cms in [False,True]:
 site=private_site if cms else public_site
 f=data if cms else {k:v for k,v in data.items() if '/admin/' not in k}
 if not cms:
  f['/api/admin/content']={'content':data['/api/admin/content']['content']}
  f['/api/admin/enquiries']=[]
 code="""<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><script>
 const offlineFixtures=FIX,offlineAssets=ASSETS;
 window.sfDashboard=DASH;
 const cache=new Map();
 async function resolveMedia(el){
 const src=el.getAttribute('src'),poster=el.getAttribute('poster');
 if(offlineAssets[poster])el.poster=offlineAssets[poster];
 if(!src||src.startsWith('blob:')||src.startsWith('data:'))return;
 if(offlineAssets[src])el.src=offlineAssets[src];
 else if(src.startsWith('/api/media/')){
  if(!cache.has(src)){
   const row=await reviewMediaStore('readonly',s=>s.get(src.split('/').pop()));
   if(!row)return;
   cache.set(src,URL.createObjectURL(row.file))
  }
  if(el.getAttribute('src')===src)el.src=cache.get(src)
 }
 }
 new MutationObserver(records=>{for(const {target,addedNodes} of records){
 if(['IMG','VIDEO'].includes(target.tagName))resolveMedia(target);
 for(const n of addedNodes){if(['IMG','VIDEO'].includes(n.tagName))resolveMedia(n);else n.querySelectorAll?.('img,video').forEach(resolveMedia)}
 }}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 const query=new URLSearchParams(location.search);
 const view=window.sfDashboard&&!query.has('site')&&!query.has('preview')?ADMIN:SITE;
 document.write(view.slice(view.indexOf('<title>')));
 </script>"""
 code=code.replace('DASH',dump(cms)).replace('ADMIN',dump(admin if cms else '')).replace(':SITE;',':'+dump(site)+';').replace('=FIX,offlineAssets=ASSETS;', '='+dump(f)+',offlineAssets='+dump(assets)+';')
 if '--resources' in sys.argv:
  code=code.replace('window.sfDashboard=', 'window.sfProductDemo=true;window.sfDashboard=')
 code=protected_page(code,[site,admin] if cms else [site])
 Path('dist').mkdir(exist_ok=True)
 Path('dist/Star-Fish-'+('CMS' if cms else 'Website')+'.html').write_text(code)
