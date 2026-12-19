'use strict';
// Original CMS dashboard: Reviews. New reviews wait here; approve to show them on the website, hide to take one down.
// Loaded after admin.js and uses its helpers.
var rvw=null,rvwFilter='pending';
async function loadReviews(){try{rvw=await api('reviews?status='+encodeURIComponent(rvwFilter))}catch(err){rvw={reviews:[],counts:{}};toast(err.message,'error')}}
const rvwItem=(col,id)=>{const c=MODEL.collections.find(x=>x.key===col),it=(doc?.collections?.[col]||[]).find(x=>x.id===id),v=it&&c?it[c.titleField]:'';return (v&&typeof v==='object'?(v[MODEL.locales[0].code]||Object.values(v)[0]):v)||(c?c.singular||c.label:col)};
const rvwStars=n=>`<span class="rvw-stars" aria-label="${n} / 5">${'★'.repeat(n)}<span>${'★'.repeat(5-n)}</span></span>`;
function reviewsPanel(){if(!rvw)return '<p class="muted">Loading…</p>';const mod=['owner','admin','editor'].includes(user?.role),del=fullAccess(),n=k=>rvw.counts?.[k]||0;
 const tabs=[['pending','Waiting'],['approved','Shown on the website'],['hidden','Hidden'],['all','All']];
 return `<div class="seg" role="tablist" aria-label="Reviews">${tabs.map(([k,l])=>`<button type="button" role="tab" class="${rvwFilter===k?'on':''}" aria-selected="${rvwFilter===k}" data-rvw-filter="${k}">${esc(l)}${k!=='all'?` <span class="count${k==='pending'&&n(k)?' has':''}">${n(k)}</span>`:''}</button>`).join('')}</div>
 ${rvw.reviews.length?`<div class="rvw-list">${rvw.reviews.map(r=>`<article class="card rvw" data-id="${esc(r.id)}"><header>${rvwStars(r.rating)}<strong>${esc(r.name)}</strong>${r.verified?`<span class="badge status-confirmed">✓ Verified booking</span>`:''}<span class="badge rvw-${esc(r.status)}">${esc(r.status==='approved'?'Shown':r.status==='hidden'?'Hidden':'Waiting')}</span><time class="small muted">${esc(new Date(r.created).toLocaleDateString(uiLocale()))}</time></header>
  <p class="small muted">${esc(rvwItem(r.collection,r.item_id))}${r.lang?' · '+esc(r.lang.toUpperCase()):''}</p>${r.body?`<p class="rvw-text">${esc(r.body)}</p>`:''}
  ${mod?`<div class="actions">${r.status!=='approved'?`<button type="button" class="primary" data-rvw-set="approved">${esc('Approve')}</button>`:''}${r.status!=='hidden'?`<button type="button" data-rvw-set="hidden">${esc('Hide')}</button>`:''}${del?`<button type="button" class="danger" data-rvw-del>${esc('Delete')}</button>`:''}</div>`:''}</article>`).join('')}</div>`
 :`<div class="card empty"><p class="muted">${esc(rvwFilter==='pending'?'No reviews are waiting. New reviews from your website appear here first.':'No reviews here yet.')}</p></div>`}
 <p class="help-text">${esc('Reviews appear on the trip or product page only after you approve them. Customers who booked get an email after their trip with a link to review it; those reviews are marked “Verified booking”. Approved ratings are also shown to Google as stars.')}</p>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-rvw-filter],[data-rvw-set],[data-rvw-del]');if(!b||tab!=='Reviews'||busy)return;
 if(b.dataset.rvwFilter){rvwFilter=b.dataset.rvwFilter;busy=true;try{await loadReviews();panel()}finally{busy=false}return}
 const id=b.closest('[data-id]')?.dataset.id;if(!id)return;
 if('rvwDel' in b.dataset&&!confirm('Delete this review for good?'))return;
 busy=true;b.disabled=true;try{if('rvwDel' in b.dataset)await api('reviews/'+id,'DELETE');else await api('reviews/'+id,'PUT',{status:b.dataset.rvwSet});await loadReviews();panel();toast('Saved')}catch(err){toast(err.message,'error')}finally{busy=false;b.disabled=false}});
