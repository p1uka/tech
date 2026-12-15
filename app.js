import { escape, icon, button, choice, date, displayAmount, listing, comparison, kitBar } from './catalog-ui.js';

const el = id => document.getElementById(id);
const query = el('query');
const params = new URLSearchParams(location.search);
const shared = params.has('kit');
const sharedIds = new Set((params.get('kit') || '').split(',').filter(Boolean));
const tools = { compare:['Сравнение','compare'], favorite:['Избранное','heart'], kit:['Комплект','box'], profile:['Профиль','person'] };
// Лепестки живут отдельно от списка. При поиске и смене вкладки ветер не начинается заново.
// Задаём координаты, размеры и фазу один раз, движение дальше считает сам браузер.
const blossoms = document.querySelector('.blossoms');
const positions = [3, 10, 22, 32, 41, 47, 51, 55, 59, 62, 65, 69, 72, 76, 80, 84, 88, 92, 96, 98, 97, 4];
positions.forEach((x, i) => {
  const petal = document.createElement('i');
  const seconds = 12 + i * 7 % 11;
  const phase = (i * 13 % positions.length + 0.5) / positions.length;
  petal.style.left = x + '%';
  petal.style.width = (i % 5 === 2 && x > 45 ? 34 : 9 + i * 9 % 16) + 'px';
  petal.style.setProperty('--opacity', x < 42 ? 0.23 : 0.32 + i % 4 * 0.12);
  petal.style.setProperty('--fall-time', seconds + 's');
  petal.style.setProperty('--delay', -phase * seconds + 's');
  petal.style.setProperty('--rest', 86 * phase + '%');
  blossoms.append(petal);
});

async function loadCatalog() {
  try {
    const response = await fetch('/tech/catalog.json');
    if (!response.ok) throw new Error('Каталог недоступен');
    return await response.json();
  } catch (error) {
    // При сбое чтения не оставляем бесконечную индикацию загрузки.
    el('content').setAttribute('aria-busy','false');
    el('results').textContent='Не удалось загрузить каталог. Обнови страницу чуть позже.';
    throw error;
  }
}
const catalog = await loadCatalog();
const demoHost=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
if (demoHost) {
  try {
    const response=await fetch('/tech/demo/catalog.json');
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) catalog.devices.push(...await response.json());
  } catch { /* Демонстрационные данные доступны только на локальном стенде. */ }
}
const hasDemo=catalog.devices.some(d=>d.demo);
const byId = new Map(catalog.devices.map(d => [d.id,d]));
const tabs = {all:'Все', ...Object.fromEntries(Object.entries(catalog.categories).map(([k,c])=>[k,c.label])),avoid:'Не рекомендуем'};
const prefix = 'tech:v1:';
function readSet(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(prefix+key) || '[]');
    return new Set(Array.isArray(ids) ? ids.filter(id=>byId.has(id)) : []);
  } catch { return new Set(); }
}
function persist(key,set) {
  try { localStorage.setItem(prefix+key,JSON.stringify([...set])); }
  catch { notify('Изменения доступны до закрытия страницы.'); }
}
let guestFavorites = readSet('guest');
let compare = readSet('compare');
let kit = readSet('kit');
let personal = new Set();
let user = null;
let view = shared ? 'kit' : 'all';
const modes=[['real','Реальные модели'],['guide','Выбор гида']];
if (hasDemo) modes.push(['demo','Демокаталог']);
let mode = modes.find(([id])=>id===params.get('mode'))?.[0] || 'real';
let order = 'editor';
let filters = {};
let authTab = 'login';
let authBusy = false;
let accountAvailable = false;
let stateVersion = 0;
const expanded = new Set();
let timer;
const listKey = key => user ? 'account:'+user.id+':'+key : key;
function loadLocalLists() {
  compare=readSet(listKey('compare'));
  kit=readSet(listKey('kit'));
}
const favorites = () => user ? personal : guestFavorites;
const term = () => query.value.trim().toLocaleLowerCase('ru');
const isList = () => Object.hasOwn(tabs,view) || Boolean(term());
function notify(text) {
  el('notice').textContent = text;
  clearTimeout(timer);
  timer=setTimeout(()=>{el('notice').textContent='';},3600);
}
async function api(path, body) {
  const options = {cache:'no-store', credentials:'same-origin'};
  if (body !== undefined) Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const response = await fetch('/api/'+path,options);
  const json = await response.json();
  if (!response.ok) throw new Error(json.error || 'Запрос не выполнен.');
  return json;
}
async function syncAccount(redraw=true) {
  if (shared) return;
  const version=++stateVersion;
  const previousId=user?.id;
  const before=JSON.stringify([user?.id,user?.name,[...personal],accountAvailable]);
  try {
    const state=await api('tech/state');
    if (version!==stateVersion) return;
    user=state.user;
    personal=new Set(state.favorites.filter(id=>byId.has(id)));
    accountAvailable=true;
  } catch {
    if (version!==stateVersion) return;
    user=null;
    personal=new Set();
    accountAvailable=false;
  }
  if (user?.id!==previousId) loadLocalLists();
  if (redraw && before!==JSON.stringify([user?.id,user?.name,[...personal],accountAvailable])) render();
}
function navigate(next) {
  view=next;
  filters={};
  query.value='';
  expanded.clear();
  authTab='login';
  render();
  if (next==='favorite' || next==='profile') void syncAccount();
}
function navigation() {
  const effective = term()?'search':view;
  el('tabs').innerHTML=shared?'':Object.entries(tabs).map(([id,label])=>
    `<button type="button" class="tab" data-view="${id}" ${id===effective?'aria-current="page"':''}>${escape(label)}</button>`).join('');
  if (shared) {
    el('tools').innerHTML='<a class="plain" href="/tech">Открыть каталог</a>';
    return;
  }
  const counts={compare:compare.size,favorite:favorites().size,kit:kit.size};
  el('tools').innerHTML=Object.entries(tools).map(([id,[label,key]])=>
    `<button class="tool ${effective===id?'active':''}" aria-label="${label}" title="${label}" data-view="${id}" ${effective===id?'aria-current="page"':''}>${icon(key)}${id==='profile'?'':`<span class="tool-label">${label}</span>`}${counts[id]?`<span class="count">${counts[id]}</span>`:''}</button>`).join('');
}
function options() {
  const listHeading={real:'Каталог периферии',guide:'Выбор гида',demo:'Выбор редакции'};
  const heading = term()?'Результаты поиска': shared?'Комплект по ссылке':view==='all'?listHeading[mode]:(tabs[view] || tools[view][0]);
  el('heading').textContent=heading;
  document.title=heading===listHeading.real ? 'Каталог периферии · Tech' : heading+' · Каталог периферии';
  if (!isList() || shared) { el('options').replaceChildren(); return; }
  const sort=[['editor','По умолчанию'],['tier','По тиру'],['cheap','Сначала дешевле'],['expensive','Сначала дороже']];
  el('options').innerHTML=`<div class="mode-field">${term()?'':`<select id="mode" aria-label="Версия каталога">${modes.map(([k,v])=>choice(k,v,mode)).join('')}</select>`}<span class="meta">Обновлено ${date(catalog.updatedAt)}</span></div><select id="order" aria-label="Сортировка">${sort.map(([k,v])=>choice(k,v,order)).join('')}</select>`;
}
const attribute = (d,k) => k==='subtype' ? catalog.audioTypes[d.subtype] : d.params[k];
function baseItems() {
  if (shared) return [...sharedIds].map(id=>byId.get(id)).filter(Boolean);
  // Собираем поисковую строку из названия, версии и обоих названий типа.
  // Например, «гарнитура», «гарнитуры» и «гарнитура H9» находят нужные модели.
  if (term()) {
    const words=term().split(/\s+/);
    return catalog.devices.filter(d=>{
      if (d.demo!==(mode==='demo')) return false;
      const keywords=[d.name,d.revision,catalog.types[d.subtype],catalog.audioTypes[d.subtype],d.params.linkType]
        .filter(Boolean).join(' ').toLocaleLowerCase('ru');
      // «Проводная» входит в слово «беспроводная», поэтому тип сверяем целиком.
      return words.every(word=>{
        if (word==='проводная' || word==='беспроводная') return d.params.linkType?.toLocaleLowerCase('ru')===word;
        return keywords.includes(word);
      });
    });
  }
  if (view==='profile') return [];
  const saved={compare,kit,favorite:favorites()}[view];
  if (saved) return [...saved].map(id=>byId.get(id)).filter(Boolean);
  const items=catalog.devices.filter(d=>d.demo===(mode==='demo'));
  if (view==='avoid') return items.filter(d=>d.warning);
  const selected=items.filter(d=>!d.warning && (mode!=='guide' || d.guidePick));
  if (view==='all') return selected.filter(d=>mode!=='demo' || d.editor);
  return selected.filter(d=>d.category===view);
}
function filterControls(items) {
  if (!catalog.categories[view] && !term()) { el('filters').replaceChildren(); return; }
  const keys=term()?[]:catalog.categories[view].filters;
  const facets=keys.map(k=>{
    const values=[...new Set(items.map(d=>attribute(d,k)).filter(Boolean))];
    return `<label>${escape(catalog.labels[k])}<select data-filter="${k}">${choice('','Все',filters[k]||'')}${values.map(v=>choice(v,v,filters[k])).join('')}</select></label>`;
  }).join('');
  el('filters').innerHTML=`<div class="filter-bar">${facets}${[['min','Цена от, ₽'],['max','Цена до, ₽']].map(([k,v])=>`<label>${v}<input class="input" type="number" min="0" step="1" inputmode="numeric" placeholder="Любая" data-filter="${k}" value="${escape(filters[k])}"></label>`).join('')}${button('reset','Сбросить')}</div>`;
}
function visible(items) {
  const filtered=items.filter(d=>Object.entries(filters).every(([k,v])=>{
    if (v==='' || v==null) return true;
    if (k!=='min' && k!=='max') return attribute(d,k)===v;
    const price=displayAmount(d);
    return price!=null && (k==='min'?price>=Number(v):price<=Number(v));
  }));
  if (!isList() || order==='editor') return filtered;
  const priceSort=order==='cheap'||order==='expensive';
  const rank=d=>priceSort?displayAmount(d):d[order]==null?null:catalog.tiers.indexOf(d[order]);
  return filtered.sort((a,b)=>{
    const x=rank(a), y=rank(b);
    if (x==null || y==null) return Number(x==null)-Number(y==null);
    return order==='expensive'?y-x:x-y;
  });
}
function profile() {
  if (user) return `<section class="panel profile"><h2>${escape(user.name)}</h2><p class="hint">Общий локальный аккаунт с тренажёром ОГЭ. В избранном: ${personal.size}.</p><div class="inline-actions">${button('favorites','Моё избранное','primary')}${button('logout','Выйти')}</div></section>`;
  if (!accountAvailable) return `<section class="panel profile"><h2>Гостевой режим</h2><p>Избранное хранится в этом браузере. Сервер аккаунтов недоступен.</p>${button('retry','Проверить подключение')}</section>`;
  const register=authTab==='register';
  return `<section class="panel profile"><div class="segment">${[['login','Вход'],['register','Регистрация']].map(([id,label])=>`<button data-action="${id}" aria-pressed="${authTab===id}">${label}</button>`).join('')}</div>
    <p class="hint">Общий аккаунт локального ОГЭ и Tech. Гостевое избранное хранится в этом браузере.</p>
    <form id="auth-form"><label>Ник<input name="name" class="input" autocomplete="username" minlength="2" maxlength="20" required></label>
    <label>Пароль<input name="password" class="input" type="password" autocomplete="${register?'new-password':'current-password'}" minlength="6" maxlength="72" required></label>
    <p class="form-error" id="auth-error" role="alert"></p><button class="primary" type="submit">${register?'Создать аккаунт':'Войти'}</button></form></section>`;
}
function empty() {
  if (shared) return '<div class="empty"><h2>В комплекте нет доступных устройств</h2></div>';
  if (view==='compare' && !term()) return `<section class="empty"><h2>Пока нечего сравнивать</h2><p class="hint">Отметь до четырёх устройств одного типа значком сравнения.</p>${button('catalog','Перейти в каталог')}</section>`;
  if (!isList()) return `<section class="empty"><h2>Здесь пока пусто</h2><p class="hint">Добавь устройства из каталога.</p>${button('catalog','Перейти в каталог')}</section>`;
  const clear=term() || Object.values(filters).some(Boolean);
  return `<section class="empty"><h2>${clear?'Совпадений нет':'В этом разделе пока нет моделей'}</h2><p class="hint">${clear?'Попробуй изменить запрос или фильтры.':'Каталог пополняется после проверки источников.'}</p>${clear?button('clear-search','Сбросить поиск и фильтры'):''}</section>`;
}
function results(items) {
  let html='';
  if (shared) {
    const missing=sharedIds.size-items.length;
    if (missing) html+=`<p class="notice-line" role="status">Недоступных позиций: ${missing}. Показаны остальные устройства.</p>`;
  }
  if (view==='profile' && !term()) { el('results').innerHTML=profile(); return; }
  if (view==='favorite' && !term()) html+=`<p class="list-info">${user?'Сохранено в аккаунте '+escape(user.name):'Гостевое избранное · В этом браузере'}</p>`;
  if (!items.length) html+=empty();
  else if (view==='compare' && !term()) html+=comparison(items,catalog);
  else {
    if (view==='kit' && !term()) html+=kitBar(items,shared);
    html+=listing(items,{catalog,expanded,favorite:favorites(),compare,kit,shared,mixed:!isList() || Boolean(term())});
  }
  el('results').innerHTML=html;
}
function render() {
  navigation();
  options();
  const base=baseItems();
  filterControls(base);
  results(visible(base));
  const demo = base.some(d=>d.demo);
  el('demo-foot').textContent=demo?'Демоданные · вымышленные модели':(!term() && isList() && mode==='demo'?'Демокаталог':'');
}
function toggle(set,id) { if (set.has(id)) set.delete(id); else set.add(id); }
async function action(key,d) {
  if (key==='expand') {
    toggle(expanded,d.id);
    const block=el('details-'+d.id);
    block.dataset.open=String(expanded.has(d.id));
    block.inert=!expanded.has(d.id);
    block.closest('article').querySelectorAll('[data-action=expand]').forEach(b=>b.setAttribute('aria-expanded',expanded.has(d.id)));
    return;
  }
  if (key==='favorite') {
    if (authBusy) return;
    if (!user) { toggle(guestFavorites,d.id); persist('guest',guestFavorites); }
    else {
      authBusy=true;
      try {
        ++stateVersion;
        const state=await api('tech/favorite',{device:d.id,selected:!personal.has(d.id),account:user.id});
        user=state.user;
        personal=new Set(state.favorites.filter(id=>byId.has(id)));
      } catch(err) { await syncAccount(false); notify(err.message); }
      finally { authBusy=false; }
    }
  } else if (key==='compare') {
    if (!compare.has(d.id) && compare.size) {
      if (byId.get([...compare][0]).subtype!==d.subtype) { notify('Для сравнения выбери устройства одного типа.'); return; }
      if (compare.size>=4) { notify('Можно сравнить до четырёх устройств.'); return; }
    }
    toggle(compare,d.id); persist(listKey('compare'),compare);
  } else if (key==='kit') { toggle(kit,d.id); persist(listKey('kit'),kit); }
  else if (key==='clear-compare') { compare.clear(); persist(listKey('compare'),compare); }
  else if (key==='favorites') { navigate('favorite'); return; }
  else if (key==='catalog') { navigate('all'); return; }
  else if (key==='reset') filters={};
  else if (key==='clear-search') { filters={}; query.value=''; }
  else if (key==='login' || key==='register') authTab=key;
  else if (key==='retry') { await syncAccount(); return; }
  else if (key==='logout') {
    await api('logout',{});
    await syncAccount(false);
    notify('Вы вышли из аккаунта.');
  } else if (key==='share') {
    const url=new URL('/tech',location.origin);
    url.searchParams.set('kit',[...kit].join(','));
    const link=el('share-link');
    link.value=url.href;
    link.hidden=false;
    try { await navigator.clipboard.writeText(link.value); notify('Ссылка на комплект скопирована.'); }
    catch { link.select(); notify('Скопируй выделенную ссылку.'); }
    return;
  }
  render();
}
document.addEventListener('click',async event=>{
  if (event.target.closest('a')) return;
  const target=event.target.closest('button');
  if (!target) {
    const row=event.target.closest('.record');
    if (row && !window.getSelection()?.toString()) row.querySelector('.model-button').click();
    return;
  }
  const next=target.dataset.view;
  const key=target.dataset.action;
  if (!next && !key) return;
  const id=target.closest('[data-id]')?.dataset.id;
  try {
    if (next) navigate(next);
    else await action(key,byId.get(id));
  } catch(err) { notify(err.message || 'Не удалось сохранить изменение.'); }
  if (!target.isConnected) {
    const root=id?document.querySelector(`[data-id="${id}"]`):document;
    const again=root?.querySelector(next?`[data-view="${next}"]`:`[data-action="${key}"]`);
    // После перерисовки сравниваем старую и новую кнопку. Заливка появляется
    // только у добавленной модели, в том числе после подтверждения от сервера.
    if (key==='favorite' && target.ariaPressed==='false' && again?.ariaPressed==='true') {
      // Первый контур остаётся видимым, второй заполняется снизу вверх.
      const outline = again.querySelector('.heart path');
      outline.after(outline.cloneNode());
      again.classList.add('just-liked');
    }
    (again || el('content')).focus({preventScroll:true});
  }
});
query.addEventListener('input',()=>{ filters={}; render(); });
document.addEventListener('change',event=>{
  const control=event.target;
  if (control.id==='mode') { mode=control.value; const url=new URL(location.href);
    if(mode==='real') url.searchParams.delete('mode'); else url.searchParams.set('mode',mode);
    history.replaceState(null,'',url); navigate(view); el('mode')?.focus(); }
  else if (control.id==='order') { order=control.value; results(visible(baseItems())); }
  else if (control.tagName==='SELECT' && control.dataset.filter) { filters[control.dataset.filter]=control.value; results(visible(baseItems())); }
});
document.addEventListener('input',event=>{
  if (event.target.tagName==='INPUT' && event.target.dataset.filter) {
    filters[event.target.dataset.filter]=event.target.value;
    results(visible(baseItems()));
  }
});
document.addEventListener('submit',async event=>{
  if (event.target.id!=='auth-form') return;
  event.preventDefault();
  if (authBusy) return;
  const form=event.target;
  const submit=form.querySelector('button[type=submit]');
  submit.disabled=true;
  authBusy=true;
  try {
    await api(authTab,Object.fromEntries(new FormData(form)));
    await syncAccount(false);
    render();
  } catch(err) { el('auth-error').textContent=err.message; }
  finally { authBusy=false; submit.disabled=false; }
});
window.addEventListener('focus',()=>{ if (!authBusy) void syncAccount(); });
document.addEventListener('visibilitychange',()=>{ if (!document.hidden && !authBusy) void syncAccount(); });
window.addEventListener('pageshow',e=>{ if (e.persisted) void syncAccount(); });
window.addEventListener('storage',e=>{
  if (shared || ![null,prefix+'guest',prefix+listKey('compare'),prefix+listKey('kit')].includes(e.key)) return;
  guestFavorites=readSet('guest'); loadLocalLists(); render();
});
document.body.classList.toggle('shared',shared);
document.querySelector('[data-icon="search"]').innerHTML=icon('search');
const sourceNames=catalog.sources.map(escape);
el('credits').innerHTML=`<span class="field-title">Источники</span>${sourceNames.slice(0,4).map(s=>`<span class="source">${s}</span>`).join('')}<details><summary>Ещё ${sourceNames.length-4}</summary><div>${sourceNames.slice(4).join(' · ')}</div></details>`;
if (demoHost && !shared) {
  const materials = document.createElement('a');
  materials.href = '/tech/materials/';
  materials.textContent = 'Материалы Tech →';
  materials.className = 'materials-link';
  el('results').after(materials);
}
await syncAccount(false);
render();
el('content').setAttribute('aria-busy','false');
