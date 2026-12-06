(()=>{
  const body=document.body;
  const root=document.documentElement;
  const ASSET_VERSION='20260922-syncguard7';
  const asset=path=>`${path}?v=${ASSET_VERSION}`;
  const storage={get:key=>{try{return localStorage.getItem(key)}catch{return null}},set:(key,value)=>{try{localStorage.setItem(key,value)}catch{}}};
  const runIdle=(task,timeout=2500)=>'requestIdleCallback' in window?requestIdleCallback(task,{timeout}):setTimeout(task,Math.min(timeout,1200));

  // Official Lucide 0.468.0 vectors; license: /assets/icons/LUCIDE-LICENSE.txt
  const ICONS={menu:"<line x1=\"4\" x2=\"20\" y1=\"12\" y2=\"12\" /><line x1=\"4\" x2=\"20\" y1=\"6\" y2=\"6\" /><line x1=\"4\" x2=\"20\" y1=\"18\" y2=\"18\" />",moon:"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\" />",sun:"<circle cx=\"12\" cy=\"12\" r=\"4\" /><path d=\"M12 2v2\" /><path d=\"M12 20v2\" /><path d=\"m4.93 4.93 1.41 1.41\" /><path d=\"m17.66 17.66 1.41 1.41\" /><path d=\"M2 12h2\" /><path d=\"M20 12h2\" /><path d=\"m6.34 17.66-1.41 1.41\" /><path d=\"m19.07 4.93-1.41 1.41\" />",close:"<path d=\"M18 6 6 18\" /><path d=\"m6 6 12 12\" />",check:"<path d=\"M20 6 9 17l-5-5\" />",alert:"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /><path d=\"M12 9v4\" /><path d=\"M12 17h.01\" />",info:"<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 16v-4\" /><path d=\"M12 8h.01\" />",plus:"<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />",minus:"<path d=\"M5 12h14\" />",chevronLeft:"<path d=\"m15 18-6-6 6-6\" />",chevronRight:"<path d=\"m9 18 6-6-6-6\" />",arrowLeft:"<path d=\"m12 19-7-7 7-7\" /><path d=\"M19 12H5\" />",arrowRight:"<path d=\"M5 12h14\" /><path d=\"m12 5 7 7-7 7\" />",pencil:"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />",clock:"<circle cx=\"12\" cy=\"12\" r=\"10\" /><polyline points=\"12 6 12 12 16 14\" />",book:"<path d=\"M12 7v14\" /><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\" />",star:"<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\" />",eraser:"<path d=\"m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21\" /><path d=\"M22 21H7\" /><path d=\"m5 11 9 9\" />",panel:"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M15 3v18\" />",keyboard:"<path d=\"M10 8h.01\" /><path d=\"M12 12h.01\" /><path d=\"M14 8h.01\" /><path d=\"M16 12h.01\" /><path d=\"M18 8h.01\" /><path d=\"M6 8h.01\" /><path d=\"M7 16h10\" /><path d=\"M8 12h.01\" /><rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" />"};
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot',"'":'&#39;'}[c]));
  const iconMarkup=name=>`<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]||ICONS.info}</svg>`;
  window.EveraIcons={markup:iconMarkup,names:Object.keys(ICONS)};

  function iconOnly(el,name){if(!el)return;const key=`only:${name}`;if(el.dataset.uiIconKey===key&&el.querySelector(':scope > .ui-icon'))return;el.innerHTML=iconMarkup(name);el.dataset.uiIconKey=key;el.classList.add('ui-icon-only');el.classList.remove('ui-iconized')}
  function iconText(el,name,label,position='start'){if(!el)return;const key=`text:${name}:${position}:${label}`;if(el.dataset.uiIconKey===key&&el.querySelector(':scope > .ui-icon'))return;const text=`<span>${escapeHtml(label)}</span>`;el.innerHTML=position==='end'?`${text}${iconMarkup(name)}`:`${iconMarkup(name)}${text}`;el.dataset.uiIconKey=key;el.classList.add('ui-iconized');el.classList.remove('ui-icon-only')}
  function preserveLiveLabelIcon(el,name,labelSelector){if(!el)return;const label=el.querySelector(labelSelector);if(!label)return;[...el.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).forEach(node=>node.remove());if(!el.querySelector(':scope > .ui-icon'))el.insertAdjacentHTML('afterbegin',iconMarkup(name));el.dataset.uiIconKey=`live:${name}`;el.classList.add('ui-iconized');el.classList.remove('ui-icon-only')}
  function isDark(){return root.classList.contains('dark')||body.classList.contains('dark')}
  function syncThemeIcons(){const name=isDark()?'sun':'moon';document.querySelectorAll('[data-theme]').forEach(btn=>{iconOnly(btn,name);btn.setAttribute('aria-label',isDark()?'切换浅色主题':'切换深色主题');btn.title=btn.getAttribute('aria-label')})}
  function upgradeControl(el){
    if(!(el instanceof Element))return;
    if(el.matches('[data-theme]'))return syncThemeIcons();
    if(el.matches('[data-menu]')){iconOnly(el,'menu');return}
    if(el.matches('.modal-clear')){iconOnly(el,'eraser');return}
    if(el.matches('.modal-close,.membership-close,.membership-nav-close,[data-drawer-close],[data-relax-drawer-close],[data-shortcut-close]')){iconOnly(el,'close');return}
    if(el.matches('[data-tool="analysis"]')){iconText(el,'book','看解析');return}
    if(el.matches('[data-tool="note"]')){iconText(el,'pencil','笔记');return}
    if(el.matches('[data-tool="timer"]')){preserveLiveLabelIcon(el,'clock','[data-timer-text]');return}
    if(el.matches('[data-prev-question],[data-paper-prev]')){iconText(el,'chevronLeft','上一题');return}
    if(el.matches('[data-next-question],[data-paper-next]')){iconText(el,'chevronRight','下一题','end');return}
    if(el.matches('[data-paper-exit]')){iconText(el,'arrowLeft','退出整套');return}
    if(el.matches('[data-manual-open]')){iconText(el,'plus','手动补录');return}
    if(el.matches('.question-favorite')){iconText(el,'star',el.classList.contains('active')?'已收藏':'收藏');return}
    if(el.matches('.shortcut-fab')){const active=el.querySelector('kbd');if(el.dataset.uiIconKey==='shortcut'&&active)return;el.innerHTML=`${iconMarkup('keyboard')}<span>快捷键</span><kbd>?</kbd>`;el.dataset.uiIconKey='shortcut';el.classList.add('ui-iconized');return}
    const raw=(el.textContent||'').trim();if(!raw)return;
    const exact={'☰':'menu','◐':body.classList.contains('dark')?'sun':'moon','×':'close','✕':'close','＋':'plus','+':'plus','−':'minus','-':'minus','‹':'chevronLeft','›':'chevronRight','⌨':'keyboard'};if(exact[raw]){iconOnly(el,exact[raw]);return}
    const prefix=[['＋ ','plus'],['+ ','plus'],['← ','arrowLeft'],['‹ ','chevronLeft'],['✓ ','check'],['✕ ','close'],['✎ ','pencil'],['◷ ','clock'],['▣ ','book'],['★ ','star'],['☆ ','star'],['⌨ ','keyboard']];for(const [token,name] of prefix){if(raw.startsWith(token)){iconText(el,name,raw.slice(token.length));return}}
    const suffix=[[' →','arrowRight'],[' ›','chevronRight']];for(const [token,name] of suffix){if(raw.endsWith(token)){iconText(el,name,raw.slice(0,-token.length),'end');return}}
  }
  function upgradeResult(el){if(!(el instanceof Element))return;const raw=(el.textContent||'').trim();if(raw.startsWith('✓ '))iconText(el,'check',raw.slice(2));else if(raw.startsWith('✕ '))iconText(el,'close',raw.slice(2))}
  function upgradeScope(scope=document){const controls=[];if(scope instanceof Element&&scope.matches('button,a'))controls.push(scope);if(scope.querySelectorAll)controls.push(...scope.querySelectorAll('button,a'));controls.forEach(upgradeControl);const results=[];if(scope instanceof Element&&scope.matches('.answer-result strong'))results.push(scope);if(scope.querySelectorAll)results.push(...scope.querySelectorAll('.answer-result strong'));results.forEach(upgradeResult)}

  const savedDark=storage.get('everflow-theme')==='dark';root.classList.toggle('dark',savedDark);body.classList.toggle('dark',savedDark);root.style.colorScheme=savedDark?'dark':'light';upgradeScope(document);
  document.querySelectorAll('[data-theme]').forEach(btn=>btn.addEventListener('click',()=>{const next=!isDark();root.classList.toggle('dark',next);body.classList.toggle('dark',next);root.style.colorScheme=next?'dark':'light';storage.set('everflow-theme',next?'dark':'light');syncThemeIcons()}));
  const observer=new MutationObserver(mutations=>{for(const mutation of mutations)mutation.addedNodes.forEach(node=>{if(node.nodeType===Node.ELEMENT_NODE)upgradeScope(node);else if(node.nodeType===Node.TEXT_NODE&&node.parentElement?.matches('button,a,.answer-result strong')){upgradeControl(node.parentElement);upgradeResult(node.parentElement)}})});observer.observe(body,{childList:true,subtree:true});

  const toast=(message,options={})=>{const type=options.type||'info',title=options.title||({success:'操作成功',error:'操作失败',info:'提示'}[type]||'提示');let stack=document.querySelector('.evera-toast-stack');if(!stack){stack=document.createElement('div');stack.className='evera-toast-stack';stack.setAttribute('aria-live','polite');document.body.appendChild(stack)}const el=document.createElement('div');el.className=`evera-toast ${type}`;const statusIcon=type==='success'?'check':type==='error'?'alert':'info';el.innerHTML=`<span class="evera-toast-icon">${iconMarkup(statusIcon)}</span><div><strong></strong><p></p></div><button class="evera-toast-x" type="button" aria-label="关闭提示">${iconMarkup('close')}</button>`;el.querySelector('strong').textContent=title;el.querySelector('p').textContent=String(message||'');const remove=()=>el.remove();el.querySelector('button').addEventListener('click',remove);stack.appendChild(el);setTimeout(remove,Number(options.duration)||3600);return el};
  const setBusy=(btn,busy,label)=>{if(!btn)return;if(busy){if(!btn.dataset.everaHtml)btn.dataset.everaHtml=btn.innerHTML;btn.disabled=true;btn.classList.add('is-busy');if(label)btn.textContent=label;return}btn.disabled=false;btn.classList.remove('is-busy');if(btn.dataset.everaHtml){btn.innerHTML=btn.dataset.everaHtml;delete btn.dataset.everaHtml}else if(label)btn.textContent=label;delete btn.dataset.uiIconKey;upgradeControl(btn)};
  const complete=(btn,label='完成',restoreMs=1400)=>{if(!btn)return;const original=btn.dataset.everaHtml||btn.innerHTML,cleanLabel=String(label||'完成').replace(/[✓✔]\s*$/,'').trim()||'完成';btn.classList.remove('is-busy');btn.disabled=true;delete btn.dataset.uiIconKey;iconText(btn,'check',cleanLabel);if(restoreMs>0)setTimeout(()=>{btn.disabled=false;btn.innerHTML=original;delete btn.dataset.everaHtml;delete btn.dataset.uiIconKey;upgradeControl(btn)},restoreMs)};
  window.EveraUI={toast,setBusy,complete,icon:iconMarkup,upgradeIcons:upgradeScope};

  const menu=document.querySelector('.mobile-panel'),menuButtons=[...document.querySelectorAll('[data-menu]')];const setMenu=open=>{if(!menu)return;menu.classList.toggle('open',open);body.classList.toggle('menu-open',open);menuButtons.forEach(btn=>btn.setAttribute('aria-expanded',open?'true':'false'))};menuButtons.forEach(btn=>{btn.setAttribute('aria-expanded','false');btn.addEventListener('click',event=>{event.stopPropagation();setMenu(!menu?.classList.contains('open'))})});menu?.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false)});document.addEventListener('click',event=>{if(menu?.classList.contains('open')&&!menu.contains(event.target)&&!event.target.closest('[data-menu]'))setMenu(false)});document.addEventListener('keydown',event=>{if(event.key==='Escape')setMenu(false)});window.addEventListener('resize',()=>{if(window.innerWidth>1040)setMenu(false)},{passive:true});

  const prefetchedRoutes=new Set();
  const prefetchRoute=target=>{
    const anchor=target?.closest?.('a[href]');
    if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
    let url;
    try{url=new URL(anchor.href,location.href)}catch{return}
    if(url.origin!==location.origin||url.pathname===location.pathname||prefetchedRoutes.has(url.pathname))return;
    prefetchedRoutes.add(url.pathname);
    const hint=document.createElement('link');
    hint.rel='prefetch';hint.href=url.pathname;hint.as='document';
    document.head.appendChild(hint);
  };
  ['pointerover','focusin','touchstart'].forEach(type=>document.addEventListener(type,event=>prefetchRoute(event.target),{passive:true,capture:true}));

  const registerServiceWorker=()=>{
    if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;
    const run=()=>navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(registration=>runIdle(()=>registration.active?.postMessage({type:'WARM_CACHE'}),5000)).catch(err=>console.warn('Everflow offline cache unavailable',err));
    runIdle(run,2500);
  };
  if(document.readyState==='complete')registerServiceWorker();else window.addEventListener('load',registerServiceWorker,{once:true});

  import(asset('/assets/js/site-nav-v2.js')).then(()=>upgradeScope(document)).catch(err=>console.error('Everflow navigation failed',err));
  runIdle(()=>import(asset('/assets/js/feedback-notifications-v1.js')).catch(err=>console.warn('Everflow feedback notification failed',err)),4200);
  if(['zhenti','relax-reader','relax','graph'].includes(body.dataset.view))import(asset('/assets/js/content-feedback-v1.js')).catch(err=>console.error('Everflow content feedback failed',err));
  if(body.dataset.view==='zhenti')import(asset('/assets/js/question-bank-switch.js')).catch(err=>console.error('Everflow question bank switch failed',err));
  if(body.dataset.view!=='zhenti'||storage.get('everflow-408-bank-source-v1')==='relax1000')return;
  if(!document.querySelector('link[href*="zhenti-nav-layout-v5.css"]')){const navCss=document.createElement('link');navCss.rel='stylesheet';navCss.href=asset('/assets/css/zhenti-nav-layout-v5.css');document.head.appendChild(navCss)}
  import(asset('/assets/js/zhenti-qwer.js')).catch(err=>console.error('Everflow 408 shortcuts failed',err));
  const srsFlow=import(asset('/assets/js/zhenti-srs-v2.js')).then(()=>import(asset('/assets/js/zhenti-srs-error-v2.js'))).then(()=>import(asset('/assets/js/zhenti-srs-reset.js'))).catch(err=>console.error('Everflow 408 SRS failed',err));
  srsFlow.finally(async()=>{try{await import(asset('/assets/js/zhenti-favorites.js'))}catch(err){console.error('Everflow 408 favorites failed',err)}try{await import(asset('/assets/js/zhenti-srs-experience.js'))}catch(err){console.error('Everflow 408 immersive SRS failed',err)}try{await import(asset('/assets/js/zhenti-srs-mobile-immersive.js'))}catch(err){console.error('Everflow 408 mobile SRS failed',err)}});
  import(asset('/assets/js/zhenti-ui-polish.js')).catch(err=>console.error('Everflow 408 UI polish failed',err));
})();
