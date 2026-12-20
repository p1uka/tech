import { drawingLibrary } from './illustrations.js?v=3bc25c653c';
import { escape, icon, button, field, choice, date, displayAmount, fitsBudget, panelContent, deviceActions, listing, comparison, kitBar } from './catalog-ui.js?v=3bc25c653c';

const el = id => document.getElementById(id);
const query = el('query');
// Выбор действует до перезагрузки и не влияет на другие окна.
const motionButton=el('motion');
let paused=false;
const motionOff=()=>paused;
function applyMotion(){
  const enabled=!motionOff();
  document.documentElement.dataset.motion=enabled?'on':'off';
  motionButton.hidden=false;
  motionButton.setAttribute('aria-pressed',String(enabled));
  motionButton.textContent='Анимация';
  motionButton.title=enabled?'Отключить движение фона и панели':'Включить движение фона и панели';
}
motionButton.onclick=()=>{
  paused=!paused;
  applyMotion();
};
applyMotion();
// Библиотека содержит только локальные элементы SVG, без внешних изображений.
document.body.insertAdjacentHTML('afterbegin',drawingLibrary());
const params = new URLSearchParams(location.search);
const shared = params.has('kit');
const sharedIds = new Set((params.get('kit') || '').split(',').filter(Boolean));
const tools = { compare:['Сравнение','compare'], favorite:['Избранное','heart'], kit:['Комплект','box'], profile:['Профиль','person'] };
// Лепестки живут отдельно от списка. При поиске и смене вкладки ветер не начинается заново.
// Задаём координаты, размеры и фазу один раз, движение дальше считает сам браузер.
const blossoms = document.querySelector('.blossoms');
const positions = [3, 12, 24, 35, 46, 55, 62, 70, 77, 85, 91, 98];
positions.forEach((x, i) => {
  const petal = document.createElement('i');
  const seconds = 10 + i * 5 % 7;
  const phase = (i * 13 % positions.length + 0.5) / positions.length;
  petal.style.left = x + '%';
  petal.style.width = (10 + i * 7 % 11) + 'px';
  petal.style.setProperty('--opacity', x < 42 ? 0.21 : 0.32 + i % 3 * 0.1);
  petal.style.setProperty('--fall-time', seconds + 's');
  petal.style.setProperty('--delay', -phase * seconds + 's');
  petal.style.setProperty('--rest', 32 * phase + '%');
  blossoms.append(petal);
});

async function loadCatalog() {
  try {
    const response = await fetch('/tech/catalog.json?v=3bc25c653c');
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
// Статический выпуск работает без API, даже когда его проверяют локально.
const staticSite=document.documentElement.hasAttribute('data-static') || location.hostname.endsWith('.github.io');
const demoHost=!staticSite && ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
if (demoHost) {
  try {
    const response=await fetch('/tech/demo/catalog.json?v=3bc25c653c');
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) catalog.devices.push(...await response.json());
  } catch { /* Демонстрационные данные доступны только на локальном стенде. */ }
}
const hasDemo=catalog.devices.some(d=>d.demo);
const byId = new Map(catalog.devices.map(d => [d.id,d]));
const tabs = {all:'Все', ...Object.fromEntries(Object.entries(catalog.categories).map(([k,c])=>[k,c.label])),avoid:'Не рекомендуем'};
const prefix = 'tech:v1:';
const guide=el('selection-guide');
el('close-guide').innerHTML=icon('remove');
el('close-guide').onclick=()=>guide.close();
el('guide-source').href=catalog.guide.url+'#gid=51524138';
guide.addEventListener('click',e=>{
  if(e.target!==guide) return;
  const r=guide.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) guide.close();
});
function showGuide() {
  // Открываем ответ для выбранной категории. Из общей выдачи начинаем
  // с расшифровки оценок, а пункты по другим категориям остаются доступны.
  const key=Object.hasOwn(catalog.categories,view) && !term()?view:'all';
  const active=guide.querySelector('[data-topic="'+key+'"]');
  for(const section of guide.querySelectorAll('details')) section.open=section===active;
  guide.querySelector('.guide-body').prepend(active);
  document.body.style.setProperty('--scroll-gap',(innerWidth-document.documentElement.clientWidth)+'px');
  guide.showModal();
  guide.querySelector('.guide-body').scrollTop=0;
}
document.addEventListener('keydown',e=>{
  if(e.key!=='/' || e.ctrlKey || e.metaKey || e.altKey || shared || document.querySelector('dialog[open]')) return;
  if(e.target.closest('input, textarea, select, [contenteditable]')) return;
  e.preventDefault();
  query.focus();
  query.select();
});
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
// Дату добавления храним отдельно от даты проверки цен. Обновление цены
// не должно переносить старое устройство в последнюю подборку.
const latestBatch=catalog.devices.reduce((last,d)=>!d.demo && d.addedAt>last ? d.addedAt : last,'');
const modes=[['real','Реальные модели'],['guide','Выбор гида']];
if(latestBatch) modes.splice(1,0,['new','Новое в каталоге']);
if (hasDemo) modes.push(['demo','Демокаталог']);
let mode = modes.find(([id])=>id===params.get('mode'))?.[0] || 'real';
// Во «Всех» сразу показываем лучшие оценки. Ручная сортировка важнее.
let order = null;
const activeOrder=()=>order ?? (view==='all'?'tier':'editor');
let filters = {};
let authTab = 'login';
let authBusy = false;
let accountAvailable = false;
let stateVersion = 0;
const panel = el('device-panel');
const panelBody = el('panel-body');
const panelTools = el('panel-tools');
let opener;
let enterFrame=0;
let slideFrame=0;
el('close-panel').innerHTML=icon('remove');
// Закрываем диалог только после обратного движения, чтобы фон и фокус
// оставались на месте. При отключённых анимациях закрытие мгновенное.
function hideDevice() {
  if (!panel.open) return;
  // Escape может прийти ещё до первого кадра. Отменяем отложенный старт,
  // чтобы уже закрытая панель не открылась повторно.
  if (enterFrame) {
    cancelAnimationFrame(enterFrame);
    enterFrame=0;
    panel.close();
    return;
  }
  if (!panel.classList.contains('shown')) return;
  cancelAnimationFrame(slideFrame);
  slideFrame=0;
  panel.classList.remove('shown');
  const slide=panel.getAnimations().find(a=>a.transitionProperty==='transform');
  if (!slide) { panel.close(); return; }
  const finish=()=>{ if (!panel.classList.contains('shown')) panel.close(); };
  slide.finished.then(finish,finish);
}
el('close-panel').onclick=hideDevice;
panel.addEventListener('cancel',e=>{ e.preventDefault(); hideDevice(); });
// У нативного диалога фокус и Escape управляются браузером. Закрываем
// по фону только если нажатие тоже началось вне панели (выделение текста).
let outside=false;
const onBackdrop=e=>e.target===panel && e.clientX<panel.getBoundingClientRect().left;
panel.addEventListener('pointerdown',e=>{ outside=onBackdrop(e); });
panel.addEventListener('click',e=>{ if (outside && onBackdrop(e)) hideDevice(); });
panel.addEventListener('close',()=>{
  if (panel.open) return;
  el('panel-status').textContent='';
  // После добавления в избранное сетка перерисовывается, исходная кнопка
  // может исчезнуть. Ищем ту же модель, сохраняя позицию прокрутки.
  if (!opener?.isConnected) {
    const row=el('results').querySelector('[data-id="'+CSS.escape(panel.dataset.id)+'"]');
    (row?.querySelector('.model-button') || el('content')).focus({preventScroll:true});
  }
  delete panel.dataset.id;
});
function updatePanelTools() {
  const d=byId.get(panel.dataset.id);
  panelTools.innerHTML=deviceActions(d,{favorite:favorites(),compare,kit,shared});
}
// На первом открытии Chrome может надолго остановиться между двумя кадрами.
// Штатный переход за это время успевает пройти половину экрана. Сохраняем
// CSS-кривую, но в фазе разгона ограничиваем шаг её времени. Никаких замеров
// размера карточек в цикле нет. Торможение снова ведёт сам браузер.
function easePanelStart() {
  const slide=panel.getAnimations().find(a=>a.transitionProperty==='transform');
  if (!slide || motionOff()) return;
  const duration=slide.effect.getTiming().duration;
  slide.pause();
  slide.currentTime=0;
  let previous=performance.now();
  let elapsed=0;
  const advance=()=>{
    if (!panel.open || !panel.classList.contains('shown') || slide.playState==='idle') return;
    const now=performance.now();
    elapsed+=Math.min(now-previous,24);
    previous=now;
    slide.currentTime=elapsed;
    if (elapsed<duration*.60 && !motionOff()) {
      slideFrame=requestAnimationFrame(advance);
    } else {
      slideFrame=0;
      slide.play();
    }
  };
  slideFrame=requestAnimationFrame(advance);
}
function showDevice(d) {
  opener=document.activeElement;
  panel.dataset.id=d.id;
  el('panel-label').innerHTML=icon(d.category in catalog.categories?d.category:'all')+'Об устройстве';
  panel.dataset.tier=d.tier || '';
  panelBody.innerHTML=panelContent(d,catalog);
  updatePanelTools();
  // Компенсируем только исчезающую полосу прокрутки у каталога,
  // сама панель при этом прилегает к правому краю экрана.
  document.body.style.setProperty('--scroll-gap',(innerWidth-document.documentElement.clientWidth)+'px');
  panel.classList.remove('shown');
  panel.showModal();
  panelBody.scrollTop=0;
  if (motionOff()) {
    panel.classList.add('shown');
    return;
  }
  // Дожидаемся показа кадра с исходной позицией за краем экрана. Иначе
  // Chromium иногда расходует начало перехода на отрисовку самого диалога.
  enterFrame=requestAnimationFrame(()=>{
    enterFrame=requestAnimationFrame(()=>{
      enterFrame=0;
      if (!panel.open) return;
      panel.classList.add('shown');
      easePanelStart();
    });
  });
}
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
  el('notice').textContent='';
  const outlet=el(panel.open?'panel-status':'notice');
  outlet.textContent = text;
  clearTimeout(timer);
  timer=setTimeout(()=>{outlet.textContent='';},3600);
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
  if (shared || staticSite) return;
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

  authTab='login';
  render();
  if (next==='favorite' || next==='profile') void syncAccount();
}
function navigation() {
  const effective = term()?'search':view;
  // Даже когда открыта категория, видно, сколько устройств доступно рядом.
  // Исключения всегда вынесены отдельно. Они не входят в число «Все».
  const countsByTab={all:0,avoid:0};
  for (const d of catalog.devices) {
    if (d.demo!==(mode==='demo') || (mode==='new' && d.addedAt!==latestBatch)) continue;
    if (d.warning) { countsByTab.avoid++; continue; }
    if (mode==='guide' && !d.guidePick) continue;
    if (mode!=='demo' || d.editor) countsByTab.all++;
    countsByTab[d.category]=(countsByTab[d.category] || 0)+1;
  }
  const shortTabs={keys:'Магнитные',mech:'Механика',avoid:'Не рекомендуем'};
  el('tabs').innerHTML=shared?'':Object.entries(tabs).filter(([id])=>mode!=='new' || id!=='avoid' || countsByTab.avoid).map(([id,label])=>
    `<button type="button" class="tab" data-view="${id}" aria-label="${escape(label)}" ${id===effective?'aria-current="page"':''}>
      ${icon(id)}<span class="tab-name">${escape(label)}</span><span class="tab-short">${escape(shortTabs[id] || label)}</span><span class="tab-total">${countsByTab[id] || 0}</span></button>`).join('');
  if (shared) {
    el('tools').innerHTML='<a class="plain" href="/tech">Открыть каталог</a>';
    return;
  }
  const counts={compare:compare.size,favorite:favorites().size,kit:kit.size};
  el('tools').innerHTML=Object.entries(tools).map(([id,[label,key]])=>
    `<button class="tool ${effective===id?'active':''}" aria-label="${label}" title="${label}" data-view="${id}" ${effective===id?'aria-current="page"':''}>${icon(key)}${id==='profile'?'':`<span class="tool-label">${label}</span>`}${counts[id]?`<span class="count">${counts[id]}</span>`:''}</button>`).join('');
}
// Меняем только раскладку, сохраняя фокус и выбранные устройства.
const layoutButton=el('layout');
function setLayout(grid){
  el('results').classList.toggle('rows',!grid);
  layoutButton.title=grid?'Показать списком':'Показать плитками';
  layoutButton.setAttribute('aria-label',layoutButton.title);
  layoutButton.innerHTML=icon(grid?'rows':'all')+'<span>'+(grid?'Список':'Плитки')+'</span>';
}
// При каждом открытии каталога начинаем с вертикальных карточек.
setLayout(true);
layoutButton.onclick=()=>setLayout(el('results').classList.contains('rows'));
function options() {
  const listHeading={real:'Каталог периферии',new:'Новое в каталоге',guide:'Выбор гида',demo:'Выбор редакции'};
  const heading = term()?'Результаты поиска': shared?'Комплект по ссылке':view==='all'?listHeading[mode]:(tabs[view] || tools[view][0]);
  el('heading').textContent=heading;
  document.title=heading===listHeading.real ? 'Каталог периферии · Tech' : heading+' · Каталог периферии';
  const showOptions=isList() && !shared;
  layoutButton.hidden=!showOptions;
  el('date-stamp').textContent=showOptions?'Обновлено '+date(catalog.updatedAt):'';
  if (!showOptions) { el('options').replaceChildren(); return; }
  const sort=[['editor','По каталогу'],['tier','По оценке'],['cheap','Сначала дешевле'],['expensive','Сначала дороже']];
  el('options').innerHTML=`<button class="guide-trigger" title="Как выбрать" aria-label="Как выбрать" data-action="guide" aria-haspopup="dialog" aria-controls="selection-guide">${icon('book')}Как выбрать</button>
    ${term()?'':`<select id="mode" aria-label="Версия каталога">${modes.map(([k,v])=>choice(k,v,mode)).join('')}</select>`}
    <label class="sorting">${icon('sort')}<select id="order" aria-label="Сортировка">${sort.map(([k,v])=>choice(k,v,activeOrder())).join('')}</select></label>`;
}
// Пишем «мышь», «мыши», «механика» или название переключателей.
// Дефисы и пробелы в названии не должны мешать поиску модели WF-1000XM5.
const normalize=s=>String(s || '').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[\s\-‑–—_]/g,'');
const aliases={mice:'мышка мышь мыши мышки',keys:'магнитка магнитные hall effect he',mech:'механика механические',audio:'аудио'};
const searchIndex=new Map(catalog.devices.map(d=>[d.id,[
  d.name,d.revision,catalog.types[d.subtype],catalog.audioTypes[d.subtype],aliases[d.category],
  // В подробном совете могут упоминаться конкуренты. Индексируем заголовок
  // особенности и фактические параметры, чтобы не спутать версии и их ПО.
  d.feature,...Object.values(d.params)
].filter(Boolean).map(normalize).join(' ')]));
const attribute = (d,k) => k==='subtype' ? catalog.audioTypes[d.subtype] : d.params[k];
function baseItems() {
  if (shared) return [...sharedIds].map(id=>byId.get(id)).filter(Boolean);
  // Собираем поисковую строку из названия, версии и обоих названий типа.
  // Например, «гарнитура», «гарнитуры» и «гарнитура H9» находят нужные модели.
  if (term()) {
    const words=term().split(/\s+/).map(normalize).filter(Boolean);
    return catalog.devices.filter(d=>{
      if (d.demo!==(mode==='demo')) return false;
      if (mode==='guide' && !d.guidePick) return false;
      if (mode==='new' && d.addedAt!==latestBatch) return false;
      const keywords=searchIndex.get(d.id);
      // «Проводная» входит в слово «беспроводная», поэтому тип сверяем целиком.
      return words.every(word=>{
        if (word==='проводная' || word==='беспроводная') return normalize(d.params.linkType)===word;
        return keywords.includes(word);
      });
    });
  }
  if (view==='profile') return [];
  const saved={compare,kit,favorite:favorites()}[view];
  if (saved) return [...saved].map(id=>byId.get(id)).filter(Boolean);
  const items=catalog.devices.filter(d=>d.demo===(mode==='demo') && (mode!=='new' || d.addedAt===latestBatch));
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
    values.sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
    return `<label>${escape(catalog.labels[k])}<select data-filter="${k}">${choice('','Все',filters[k]||'')}${values.map(v=>choice(v,v,filters[k])).join('')}</select></label>`;
  }).join('');
  el('filters').innerHTML=`<div class="filter-bar">${facets}${[['min','Цена от, ₽'],['max','Цена до, ₽']].map(([k,v])=>`<label>${v}<input class="input" type="number" min="0" step="1" inputmode="numeric" placeholder="Любая" data-filter="${k}" value="${escape(filters[k])}"></label>`).join('')}${button('reset','Сбросить')}</div>`;
}
function visible(items) {
  const {min,max,...facets}=filters;
  const filtered=items.filter(d=>fitsBudget(d,min,max) &&
    Object.entries(facets).every(([k,v])=>!v || attribute(d,k)===v));
  const order=activeOrder();
  if (!isList() || order==='editor') return filtered;
  const priceSort=order==='cheap'||order==='expensive';
  const rank=d=>{
    if (priceSort) return displayAmount(d);
    const index=catalog.tiers.indexOf(d.tier);
    return index<0?null:index;
  };
  return filtered.sort((a,b)=>{
    const x=rank(a), y=rank(b);
    if (x==null || y==null) return Number(x==null)-Number(y==null);
    return order==='expensive'?y-x:x-y;
  });
}
function profile() {
  if (user) return `<section class="panel profile"><h2>${escape(user.name)}</h2><p class="hint">Общий локальный аккаунт с тренажёром ОГЭ. В избранном: ${personal.size}.</p><div class="inline-actions">${button('favorites','Моё избранное','primary')}${button('logout','Выйти')}</div></section>`;
  if (staticSite) return '<section class="panel profile"><h2>Гостевой режим</h2><p>Избранное, сравнение и комплект сохраняются в этом браузере. Чтобы поделиться комплектом, скопируй ссылку в разделе «Комплект».</p></section>';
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
const deviceNoun=new Intl.PluralRules('ru');
function deviceCount(n) {
  const name={one:'устройство',few:'устройства',many:'устройств',other:'устройства'};
  return n+' '+name[deviceNoun.select(n)];
}
const realCount=catalog.devices.filter(d=>!d.demo).length;
function results(items) {
  let html='';
  // Общее число включает устройства с предупреждениями, выдача — только
  // выбранную вкладку. При вводе фильтра счётчик обновляется без потери фокуса.
  const total=view==='all' && mode==='real' && !term() && !shared;
  el('results-count').textContent=!term() && view==='profile'?'':total
    ? deviceCount(realCount)+' в каталоге' : deviceCount(items.length);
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
    html+=listing(items,{catalog,favorite:favorites(),compare,kit,shared,mixed:!isList() || Boolean(term())});
  }
  el('results').innerHTML=html;
}
function render() {
  if (panel.open) {
    const focused=document.activeElement?.dataset.action;
    updatePanelTools();
    if (focused) panelTools.querySelector('[data-action="'+focused+'"]')?.focus({preventScroll:true});
  }
  navigation();
  options();
  const base=baseItems();
  filterControls(base);
  results(visible(base));
  const demo = base.some(d=>d.demo);
  el('demo-foot').textContent=demo?'Демоданные · вымышленные модели':(!term() && isList() && mode==='demo'?'Демокаталог':'');
}
function toggle(set,id) { if (set.has(id)) set.delete(id); else set.add(id); }
// Избранное, сравнение и комплект обычно меняют только одну кнопку и счётчик.
// Пока список остаётся тем же, не пересоздаём сетку из двухсот карточек.
function refreshAction(key,d) {
  const item=el('results').querySelector('[data-id="'+CSS.escape(d.id)+'"]');
  if (!item || !isList()) { render(); return; }
  const picked={favorite:favorites(),compare,kit}[key].has(d.id);
  const name={favorite:'heart',compare:'compare',kit:picked?'added':'add'}[key];
  const control=item.querySelector('button[data-action="'+key+'"]');
  if (control) control.outerHTML=field(key,control.getAttribute('aria-label'),name,picked);
  navigation();
  if (panel.open) {
    const focused=document.activeElement?.dataset.action;
    updatePanelTools();
    if (focused) panelTools.querySelector('[data-action="'+focused+'"]')?.focus({preventScroll:true});
  }
}
async function action(key,d) {
  if (key==='expand') { showDevice(d); return; }
  if (key==='guide') { showGuide(); return; }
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
  if (d && ['favorite','compare','kit'].includes(key)) refreshAction(key,d);
  else render();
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
  if (!target.isConnected && !panel.open) {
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
    history.replaceState(null,'',url); navigate(mode==='new' && view==='avoid'?'all':view); el('mode')?.focus(); }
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
// Подписи лицензированных фотографий доступны одной свёрнутой
// группой внизу сайта. В карточках нет служебных ссылок и подписей.
const licensed=catalog.devices.filter(d=>d.photoLicense);
el('credits').innerHTML=licensed.length ? `<details><summary>Права на фотографии</summary>${licensed.map(d=>
  `<p>${escape(d.name)} · ${escape(d.photoCredit)} · <a href="${escape(d.photoLicense.source)}" target="_blank" rel="noopener noreferrer">Оригинал</a> · <a href="${escape(d.photoLicense.url)}" target="_blank" rel="noopener noreferrer">${escape(d.photoLicense.name)}</a> · уменьшено, WebP</p>`
).join('')}</details>` : '';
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
