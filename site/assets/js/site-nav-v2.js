(()=>{
  if(!document.querySelector('link[data-interaction-guard]')){
    const guard=document.createElement('link');guard.rel='stylesheet';guard.href='/assets/css/interaction-guard.css?v=20260824-privacy4';guard.dataset.interactionGuard='';document.head.appendChild(guard);
  }
  const path=location.pathname.replace(/\/{2,}/g,'/');
  const items=[
    {href:'/',label:'首页',match:p=>p==='/'},
    {href:'/study/',label:'学习',match:p=>p.startsWith('/study/')||p.startsWith('/408/')},
    {href:'/visual/',label:'算法可视化',match:p=>p.startsWith('/visual/')},
    {href:'/zhenti/',label:'题库',match:p=>p.startsWith('/zhenti/')},
    {href:'/chat-next/',label:'AI学习助手',match:p=>p.startsWith('/chat-next/')||p.startsWith('/chat/')},
    {href:'/relax/',label:'组卷',match:p=>p.startsWith('/relax/')},
    {href:'/graph/',label:'整体图谱',match:p=>p.startsWith('/graph/')},
    {href:'/links/',label:'资源',match:p=>p.startsWith('/links/')},
    {href:'/archive/',label:'通知通告',match:p=>p.startsWith('/archive/')||p.startsWith('/notice/')||p.startsWith('/post/')},
    {href:'/account/',label:'账户',match:p=>p.startsWith('/account/')}
  ];
  const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
  const write=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
  const membershipHidden=()=>read('everflow-membership-nav-hidden-v1')==='1';
  const closeIcon=()=>window.EveraIcons?.markup?.('close')||'<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  function build(container,mobile=false){
    if(!container)return;
    if(container.dataset.everaBootNav==='1')return;
    const theme=container.querySelector('[data-theme]');
    const frag=document.createDocumentFragment();
    for(const item of items){
      const a=document.createElement('a');a.href=item.href;a.textContent=item.label;if(item.match(path))a.classList.add('active');frag.appendChild(a);
    }
    if(theme)frag.appendChild(theme);
    container.replaceChildren(frag);
    const account=[...container.querySelectorAll('a')].find(a=>new URL(a.href,location.href).pathname.replace(/\/+$/,'')==='/account');
    if(!account)return;
    const wrap=document.createElement(mobile?'div':'span');wrap.className='membership-nav-entry'+(membershipHidden()?' is-hidden':'');
    const link=document.createElement('a');link.href='/membership/';link.textContent='购买会员';if(path.startsWith('/membership/'))link.classList.add('active');
    const close=document.createElement('button');close.type='button';close.className='membership-nav-close ui-icon-only';close.innerHTML=closeIcon();close.setAttribute('aria-label','关闭购买会员入口');close.title='关闭';
    close.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();write('everflow-membership-nav-hidden-v1','1');document.querySelectorAll('.membership-nav-entry').forEach(node=>node.classList.add('is-hidden'))});
    wrap.append(link,close);account.before(wrap);
  }

  build(document.querySelector('.links'));
  build(document.querySelector('.mobile-panel'),true);
  document.querySelectorAll('.membership-nav-close').forEach(close=>{if(close.dataset.everaNavBound==='1')return;close.dataset.everaNavBound='1';close.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();write('everflow-membership-nav-hidden-v1','1');document.querySelectorAll('.membership-nav-entry').forEach(node=>node.classList.add('is-hidden'))})});

  const panel=document.querySelector('.mobile-panel');
  const dismissMenu=()=>{
    panel?.classList.remove('open');
    document.body.classList.remove('menu-open');
    document.querySelectorAll('[data-menu]').forEach(btn=>btn.setAttribute('aria-expanded','false'));
  };
  const topLayerOpen=()=>document.body.classList.contains('evera-modal-open')||document.body.classList.contains('evera-immersive-open')||document.body.classList.contains('relax-reset-open')||document.body.classList.contains('srs-immersive-fallback')||Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  const layerObserver=new MutationObserver(()=>{if(topLayerOpen())dismissMenu()});
  layerObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('fullscreenchange',dismissMenu);document.addEventListener('webkitfullscreenchange',dismissMenu);

  // Prevent accidental double taps/clicks on expensive or destructive actions while preserving normal buttons.
  const guarded='button[data-generate],button[data-submit],button[data-relax-reset-do],button[data-srs-reset-do]';
  document.addEventListener('click',event=>{
    const button=event.target?.closest?.(guarded);if(!button)return;
    const now=performance.now(),last=Number(button.dataset.everaActionAt||0);
    if(last&&now-last<420){event.preventDefault();event.stopImmediatePropagation();return}
    button.dataset.everaActionAt=String(now);
    window.setTimeout(()=>{if(button.isConnected)delete button.dataset.everaActionAt},500);
  },true);

  document.addEventListener('everflow:membership-change',event=>{
    if(!event.detail?.active)return;
    write('everflow-membership-nav-hidden-v1','1');
    document.querySelectorAll('.membership-nav-entry').forEach(node=>node.classList.add('is-hidden'));
  });
  document.dispatchEvent(new CustomEvent('everflow:navigation-ready'));
})();
