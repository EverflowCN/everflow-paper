(()=>{
  'use strict';
  if(window.__EVERFLOW_WORKSPACE_ICONS__)return;
  window.__EVERFLOW_WORKSPACE_ICONS__=true;

  // Official Lucide 0.468.0 vectors; license: /assets/icons/LUCIDE-LICENSE.txt
  const ICONS={
    overview:"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />",
    analytics:"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /><path d=\"M18 17V9\" /><path d=\"M13 17V5\" /><path d=\"M8 17v-3\" />",
    users:"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><circle cx=\"9\" cy=\"7\" r=\"4\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><path d=\"M16 3.13a4 4 0 0 1 0 7.75\" />",
    membership:"<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\" /><path d=\"M13 5v2\" /><path d=\"M13 17v2\" /><path d=\"M13 11v2\" />",
    codes:"<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />",
    notices:"<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /><path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />",
    resources:"<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\" /><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\" />",
    quality:"<path d=\"M21 10.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.5\" /><path d=\"m9 11 3 3L22 4\" />",
    risks:"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /><path d=\"M12 9v4\" /><path d=\"M12 17h.01\" />",
    feedback:"<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\" /><path d=\"M13 8H7\" /><path d=\"M17 12H7\" />",
    oxygen:"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /><path d=\"M21 3v5h-5\" /><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /><path d=\"M8 16H3v5\" />",
    audit:"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /><path d=\"m9 14 2 2 4-4\" />",
    operations:"<line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\" /><line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\" /><line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\" /><line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\" /><line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\" /><line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\" /><line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\" /><line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\" /><line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\" />",
    quota:"<line x1=\"18\" x2=\"18\" y1=\"20\" y2=\"10\" /><line x1=\"12\" x2=\"12\" y1=\"20\" y2=\"4\" /><line x1=\"6\" x2=\"6\" y1=\"20\" y2=\"14\" />",
    system:"<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\" /><circle cx=\"12\" cy=\"12\" r=\"3\" />",
    home:"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
    account:"<circle cx=\"12\" cy=\"8\" r=\"5\" /><path d=\"M20 21a8 8 0 0 0-16 0\" />",
    minus:"<path d=\"M5 12h14\" />",
    plus:"<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />",
    close:"<path d=\"M18 6 6 18\" /><path d=\"m6 6 12 12\" />"
  };
  const svg=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]||ICONS.overview}</svg>`;
  const iconWrap=name=>`<span class="ws-nav-icon" aria-hidden="true">${svg(name)}</span>`;

  function navKey(el){
    if(el.dataset.wsNav)return el.dataset.wsNav;
    if(el.hasAttribute('data-quota-active')||el.hasAttribute('data-ws-quota-entry'))return'quota';
    const href=el.getAttribute('href')||'';
    const hash=(href.match(/#([\w-]+)/)||[])[1];
    if(hash&&ICONS[hash])return hash;
    if(href.includes('limits'))return'quota';
    if(href.includes('account'))return'account';
    return'home';
  }
  function upgradeNav(){
    document.querySelectorAll('.ws3 .ws-nav button,.ws3 .ws-nav a').forEach(el=>{
      [...el.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).forEach(node=>node.remove());
      const key=navKey(el);
      let holder=el.querySelector(':scope > .ws-nav-icon');
      if(!holder){el.insertAdjacentHTML('afterbegin',iconWrap(key));holder=el.querySelector(':scope > .ws-nav-icon')}
      else if(holder.dataset.icon!==key)holder.innerHTML=svg(key);
      holder.dataset.icon=key;
    });
  }
  function iconOnly(el,name){
    if(!el||el.dataset.wsVectorIcon===name)return;
    el.dataset.wsVectorIcon=name;
    el.innerHTML=svg(name);
    el.classList.add('ws-vector-control');
    if(!el.getAttribute('aria-label'))el.setAttribute('aria-label',name==='close'?'关闭':name==='plus'?'增加':'减少');
  }
  function upgradeControls(root=document){
    const query=(selector,icon)=>root.querySelectorAll?.(selector).forEach(el=>iconOnly(el,icon));
    query('[data-time-hour-dec],[data-time-minute-dec]','minus');
    query('[data-time-hour-inc],[data-time-minute-inc]','plus');
    query('.ws-drawer-close','close');
  }
  function installStyle(){
    if(document.getElementById('everflow-workspace-vector-icons'))return;
    const style=document.createElement('style');
    style.id='everflow-workspace-vector-icons';
    style.textContent='.ws3 .ws-vector-control{font-size:0!important;line-height:0!important;color:#737a84!important;display:grid!important;place-items:center!important}.ws3 .ws-vector-control::before,.ws3 .ws-vector-control::after{content:none!important;display:none!important}.ws3 .ws-vector-control>svg{display:block;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.ws3 .ws-drawer-close.ws-vector-control{color:#5f6570!important}.ws3 .ws-nav-icon svg{vector-effect:non-scaling-stroke}';
    document.head.appendChild(style);
  }
  function upgrade(root=document){upgradeNav();upgradeControls(root)}
  function boot(){installStyle();upgrade()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  const observer=new MutationObserver(mutations=>{
    let needsNav=false;
    for(const mutation of mutations){
      for(const node of mutation.addedNodes){
        if(node.nodeType!==Node.ELEMENT_NODE)continue;
        if(node.matches?.('.ws-nav,.ws-nav *'))needsNav=true;
        upgradeControls(node);
      }
    }
    if(needsNav)upgradeNav();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
})();
