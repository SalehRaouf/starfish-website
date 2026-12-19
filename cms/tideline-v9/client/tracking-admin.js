'use strict';
// Original CMS dashboard: Tracking (owners and admins). Loaded after admin.js and uses its helpers.
var trk=null,trkTest=null;
async function loadTracking(){try{trk=await api('tracking')}catch(err){toast(err.message,'error')}}
const trkField=(k,label,ph,help,extra='')=>`<label class="field"><span class="lbl">${esc(label)}</span><input name="${k}" value="${esc(trk[k]||'')}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false" dir="ltr" ${extra}><small class="help-text">${help}</small></label>`;
const trkSecret=(k,label,help)=>`<label class="field"><span class="lbl">${esc(label)}</span><input name="${k}" type="password" value="" placeholder="${trk[k]?esc('Saved: '+trk[k]):'Not set'}" autocomplete="new-password" spellcheck="false" dir="ltr">${trk[k]?`<button type="button" class="linkish" data-trk-clear="${k}">Remove the saved key</button>`:''}<small class="help-text">${help}</small></label>`;
const trkLast=k=>{const l=trk.last?.[k];return l?`<p class="small ${l.ok?'ok-text':'warn'}">${l.ok?'✓':'!'} ${esc(l.ok?'Last sale sent':'Last send failed')} · ${esc(new Date(l.at).toLocaleString(uiLocale()))} · ${esc(l.detail||'')}</p>`:''};
function trackingPanel(){if(!trk)return '<p class="muted">Loading…</p>';const ed=canEdit()&&fullAccess(),both=trk.ga4&&trk.gtm;
 const ev=[['Page view','page_view (virtual_page_view in Tag Manager)','PageView','page','PAGE_VIEW'],['Trip or product opened','view_item','ViewContent','ViewContent','VIEW_CONTENT'],['Added to cart','add_to_cart','AddToCart','AddToCart','ADD_CART'],['Checkout started','begin_checkout','InitiateCheckout','InitiateCheckout','START_CHECKOUT'],['Paid booking','purchase','Purchase','CompletePayment','PURCHASE'],['Booking request or form sent','generate_lead','Lead','SubmitForm','RESERVE / SIGN_UP']];
 return `<form id="trk-form" class="trk" novalidate>
 <div class="card"><h2>Google</h2><div class="fields">
  ${trkField('ga4','Google Analytics 4 · Measurement ID','G-XXXXXXXXXX','Analytics → Admin → Data streams → your website → Measurement ID.')}
  ${trkField('gtm','Google Tag Manager · Container ID','GTM-XXXXXXX','Tag Manager → your container → the ID next to its name.')}
 </div>
 ${both?'<p class="notice warn">You set both. If your Tag Manager container also has a Google tag with this GA4 ID, leave the GA4 field empty, or every visit is counted twice.</p>':''}
 <fieldset class="trk-mode"><legend class="lbl">Tag Manager mode</legend>
  <label class="radio-card"><input type="radio" name="gtmMode" value="standard" ${trk.gtmMode!=='full'?'checked':''}><span><strong>Standard (recommended)</strong><small>Google and Meta tags, tag templates, and tags from the domains you list below. Custom HTML tags are blocked.</small></span></label>
  <label class="radio-card"><input type="radio" name="gtmMode" value="full" ${trk.gtmMode==='full'?'checked':''}><span><strong>Full: allow Custom HTML tags</strong><small>Any code you publish in Tag Manager runs on the public website (not on this dashboard). Only give Tag Manager access to people you trust: their tags can read what visitors type in the booking form. Card details are always typed on the payment gateway’s own page.</small></span></label>
 </fieldset>
 <p class="help-text">In Google Analytics, turn off <em>Data streams → Enhanced measurement → Page views → Page changes based on browser history events</em>: the website sends its own page views, so they would otherwise count twice.</p></div>
 <div class="card"><h2>Ad pixels</h2><p class="muted">Loaded only for visitors who accept marketing cookies.</p><div class="fields">
  ${trkField('meta','Meta (Facebook, Instagram) · Pixel ID','123456789012345','Events Manager → Data sources → your pixel → Pixel ID (numbers only).','inputmode="numeric"')}
  ${trkField('tiktok','TikTok · Pixel ID','C1A2B3C4D5E6F7G8H9I0','TikTok Ads Manager → Assets → Events → Web events → your pixel → Pixel ID.')}
  ${trkField('snap','Snapchat · Pixel ID','xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx','Snapchat Ads Manager → Events Manager → your pixel → Pixel ID.')}
 </div></div>
 <div class="card"><h2>Sales reported from the server</h2><p class="muted">Paid bookings are also sent straight from the server, so they count even when a browser blocks pixels (ad blockers, Safari). Meta and Google remove the duplicate when both arrive. Keys are stored encrypted and never shown again.</p>${trk.encryption?'':'<p class="notice warn">The server has no encryption key, so keys can’t be saved yet (CMS_ENCRYPTION_KEY).</p>'}<div class="fields">
  ${trkSecret('serverMeta','Meta Conversions API · Access token','Events Manager → your pixel → Settings → Conversions API → Generate access token. Needs the Meta Pixel ID above.')}
  ${trkField('metaTestCode','Meta · Test event code (optional)','TEST12345','Events Manager → Test events. While it is set, sales show under Test events only; remove it to go live.')}
  ${trkSecret('serverGa4','Google Analytics · Measurement Protocol API secret','Analytics → Admin → Data streams → your website → Measurement Protocol API secrets → Create. Needs the GA4 Measurement ID above.')}
 </div>${trkLast('meta')}${trkLast('ga4')}${ed?'<button type="button" data-trk-test>Send a test</button>':''}${trkTest?`<ul class="trk-test">${Object.entries(trkTest).map(([k,r])=>`<li class="${r.ok?'ok-text':'warn'}">${r.ok?'✓':'!'} <strong>${esc({meta:'Meta',ga4:'Google Analytics',none:'Nothing to test'}[k]||k)}</strong> · ${esc(r.detail||'')}</li>`).join('')}</ul>`:''}</div>
 <div class="card"><h2>Cookie consent</h2><label class="check-row"><input type="checkbox" name="consent" ${trk.consent?'checked':''}> Ask visitors before tracking (recommended)</label><p class="help-text">A banner in the visitor’s language offers Accept all, Only necessary, or a choice between analytics and marketing. Google tags wait in Consent Mode until the visitor chooses; ad pixels load only after they accept marketing. The website footer gets a “Cookie settings” link. Turn this off only if you use your own consent tool.</p></div>
 <div class="card"><h2>More domains (Standard mode)</h2><label class="field wide"><span class="lbl">Other tag domains</span><textarea name="domains" rows="3" dir="ltr" placeholder="static.hotjar.com&#10;*.clarity.ms">${esc((trk.domains||[]).join('\n'))}</textarea><small class="help-text">For tags you add in Tag Manager from other companies (one per line, e.g. static.hotjar.com or *.clarity.ms). The website lets them load scripts, images and connections. Not needed in Full mode.</small></label></div>
 <div class="card"><h2>What the website sends</h2><div class="table-wrap"><table class="lines"><thead><tr><th>When</th><th>Google (and Tag Manager)</th><th>Meta</th><th>TikTok</th><th>Snapchat</th></tr></thead><tbody>${ev.map(r=>`<tr>${r.map((c,i)=>`<td>${i?`<code>${esc(c)}</code>`:esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="help-text">Tag Manager receives these as dataLayer events with GA4 ecommerce data (item ID, name, category, price, quantity, currency and value), plus <code>consent_update</code>. The website changes pages without reloading, so trigger page tags on <code>virtual_page_view</code> (or History Change). Imported pages load Google Analytics and the pixels but never Tag Manager’s Custom HTML.</p></div>
 ${ed?'<div class="trk-save"><button type="submit" class="primary">Save tracking</button><span class="muted small">Changes reach the website on the next page load.</span></div>':''}
 </form>`}
async function saveTracking(form,extra={}){const v={...extra};for(const k of ['ga4','gtm','meta','tiktok','snap','metaTestCode'])v[k]=form.elements[k].value.trim();v.gtmMode=form.elements.gtmMode.value;v.consent=form.elements.consent.checked;v.domains=form.elements.domains.value;
 for(const k of ['serverMeta','serverGa4']){const x=form.elements[k].value.trim();if(x)v[k]=x}
 form.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
 try{trk=await api('tracking','PUT',v);trkTest=null;panel();toast('Saved. The website uses it from the next page load.')}
 catch(err){(err.fields||[]).forEach(k=>form.elements[k]?.closest('label,fieldset')?.classList.add('invalid'));toast(err.message,'error')}}
document.addEventListener('submit',async e=>{if(e.target.id!=='trk-form')return;e.preventDefault();if(!fullAccess()||busy)return;busy=true;try{await saveTracking(e.target)}finally{busy=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-trk-test],[data-trk-clear]');if(!b||busy||!fullAccess())return;
 if(b.dataset.trkClear){if(!confirm('Remove the saved key? Sales stop being sent from the server to this service.'))return;busy=true;try{await saveTracking($('#trk-form'),{[b.dataset.trkClear]:''})}finally{busy=false}return}
 busy=true;b.disabled=true;try{trkTest=await api('tracking/test','POST',{});panel()}catch(err){toast(err.message,'error')}finally{busy=false;b.disabled=false}});
