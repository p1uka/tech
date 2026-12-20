import { illustration } from './illustrations.js?v=3bc25c653c';

const paths = {
  rows:'<path d="M4 5h16M4 12h16M4 19h16"/>',
  all:'<rect x="3" y="3" width="7.2" height="7.2" rx="1.8"/><rect x="13.8" y="3" width="7.2" height="7.2" rx="1.8"/><rect x="3" y="13.8" width="7.2" height="7.2" rx="1.8"/><rect x="13.8" y="13.8" width="7.2" height="7.2" rx="1.8"/>',
  mice:'<rect x="5.1" y="2" width="13.8" height="20" rx="6.8"/><path d="M12 6v3.7"/>',
  audio:'<path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="4.8" height="8.5" rx="2.2"/><rect x="16.2" y="12" width="4.8" height="8.5" rx="2.2"/>',
  keys:'<path d="M3 4v9a9 9 0 0 0 18 0V4h-5v9a4 4 0 0 1-8 0V4H3Zm0 5h5m8 0h5"/>',
  mech:'<rect x="1.6" y="5" width="20.8" height="14" rx="2.6"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15.2h8"/>',
  avoid:'<circle cx="12" cy="12" r="9.3"/><path d="M12 7.4v5.1m0 4h.01"/>',
  book:'<path d="M12 5.2v15a10 10 0 0 0-9.6-1.1V4.2A10 10 0 0 1 12 5.2Zm0 0a10 10 0 0 1 9.6-1v14.9a10 10 0 0 0-9.6 1.1"/>',
  sort:'<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m4-4-4 4-4-4"/>',
  arrow:'<path d="M4.6 12h14.8M13 5.6l6.4 6.4-6.4 6.4"/>',
  tick:'<path d="m4 13 5 5L20 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 4.7 4.7"/>',
  compare:'<path d="M5.5 18v-5m6.5 5V6m6.5 12V9.5"/>',
  heart:'<path d="M12 20.2s-8.7-5.7-8.7-11.4a4.7 4.7 0 0 1 8.7-2.4 4.7 4.7 0 0 1 8.7 2.4C20.7 14.5 12 20.2 12 20.2Z"/>',
  box:'<path d="M4.6 7.5 10.7 4a2.6 2.6 0 0 1 2.6 0l6.1 3.5a2 2 0 0 1 1 1.7v6.2a2 2 0 0 1-1 1.8l-6.1 3.4a2.6 2.6 0 0 1-2.6 0l-6.1-3.4a2 2 0 0 1-1-1.8V9.2a2 2 0 0 1 1-1.7Zm.2.7 7.2 4 7.2-4M12 12.2v7"/>',
  person:'<circle cx="12" cy="8" r="3.5"/><path d="M4.8 20a7.3 7.3 0 0 1 14.4 0"/>',
  add:'<rect x="3" y="3" width="18" height="18" rx="6"/><path d="M8.5 12h7m-3.5-3.5v7"/>',
  added:'<rect x="3" y="3" width="18" height="18" rx="6"/><path d="m8 12 2.8 2.8 5.2-5.4"/>',
  chevron:'<path d="m6.3 9.5 4.8 4.8a1.3 1.3 0 0 0 1.8 0l4.8-4.8"/>',
  remove:'<path d="m7 7 10 10M17 7 7 17"/>'
};
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const icon = key => `<svg class="ico ${key==='search'?'magnifier':key}" aria-hidden="true" viewBox="0 0 24 24">${paths[key]}</svg>`;
const rubles = new Intl.NumberFormat('ru-RU', {useGrouping:'always'});
export const money = value => value == null ? 'Нет данных' : `${rubles.format(value)} ₽`;
export const date = value => value?.split('-').reverse().join('.') || 'Нет данных';
const allOffers = device => [...device.offers, ...(device.retailOffers || [])];
export function minimum(device, condition='new') {
  const values = allOffers(device).filter(o => o.condition === condition && o.status === 'available' && Number.isFinite(o.amount) && o.amount > 0);
  return values.length ? Math.min(...values.map(o => o.amount)) : null;
}
export function tier(value) {
  // В сравнении и в сетке используем одну палитру. Пустая оценка остаётся нейтральной.
  return `<span class="tier" data-tier="${escape(value)}" ${value ? '' : 'aria-label="Нет оценки" title="Нет оценки"'}>${escape(value || '—')}</span>`;
}
export const button = (action, label, cls='plain') => `<button type="button" class="${cls}" data-action="${action}">${escape(label)}</button>`;
export function choice(value,label,selected) {
  return `<option value="${escape(value)}" ${value===selected?'selected':''}>${escape(label)}</option>`;
}
export const field = (action, label, key, selected=false) => `<button type="button" class="control ${selected?'selected':''}" data-action="${action}" aria-label="${escape(label)}" title="${escape(label)}" aria-pressed="${selected}">${icon(key)}</button>`;

const stores = {
  Ozon: {label:'Ozon', key:'ozon', mark:'Ozon', search:'https://www.ozon.ru/search/?text='},
  Wildberries: {label:'Wildberries', key:'wb', mark:'WB', search:'https://www.wildberries.ru/catalog/0/search.aspx?search='},
  DNS: {label:'DNS', key:'dns', mark:'DNS', search:'https://www.dns-shop.ru/search/?q='},
  Авито: {label:'Авито', key:'avito', mark:'Авито', search:'https://www.avito.ru/rossiya?q='},
  'Dr.Head': {label:'Dr.Head', key:'drhead', mark:'DH', search:'https://doctorhead.ru/search/?q='},
  SkillUp: {label:'SkillUp', key:'skillup', mark:'SU', search:'https://skillup.market/search/?q='}
};
function offerText(offer) {
  if (offer.status === 'unavailable') return 'Нет в наличии';
  if (offer.status === 'available') return money(offer.amount);
  return offer.snapshot ? money(offer.snapshot)+' · снимок' : 'Нет данных';
}
function priceInfo(d) {
  const live=minimum(d);
  const snapshots=allOffers(d).filter(o=>o.condition==='new' && o.snapshot && o.status!=='unavailable' && o.status!=='available');
  const best=snapshots.length?snapshots.reduce((a,b)=>a.snapshot<=b.snapshot?a:b):null;
  if (live!=null) {
    const {shop,checkedAt}=allOffers(d).find(o=>o.status==='available' && o.condition==='new' && o.amount===live);
    const note=best && best.snapshot<live?`Снимок ${best.shop}: ${money(best.snapshot)} · ${best.snapshotLabel}`:null;
    return {amount:live,label:d.demo?'Цена от · демо':'Цена от · '+shop+(checkedAt?' · '+date(checkedAt):''),note};
  }
  if (best) {
    return {amount:best.snapshot,label:best.shop+' · снимок',note:best.snapshotLabel};
  }
  // Ориентир в долларах нельзя сравнивать с рублёвым бюджетом.
  if (d.guideForeign) return {amount:null,text:d.guideForeign.text,label:'Ориентир гида',note:d.guideForeign.label};
  if (d.guidePrice) {
    const {amount,maxAmount,label} = d.guidePrice;
    const from = /· от$/.test(label);
    return {
      amount,maxAmount,label:'Ориентир гида',note:from ? label.replace(/ · от$/, '') : label,
      text:maxAmount ? `${rubles.format(amount)}–${money(maxAmount)}` : from ? 'от '+money(amount) : null
    };
  }
  return {amount:null,text:'Нет цены',label:'Поиск в магазинах'};
}
// Фильтр пропускает диапазон, если он хотя бы частично попадает в бюджет.
// При наличии предложения магазина границы старого ориентира больше не действуют.
export const displayAmount = d => priceInfo(d).amount;
export function fitsBudget(d, min, max) {
  if (!min && !max) return true;
  const {amount,maxAmount=amount} = priceInfo(d);
  return amount!=null && (!min || maxAmount>=Number(min)) && (!max || amount<=Number(max))
    && (!min || !max || Number(min)<=Number(max));
}
function marketLinks(d) {
  return d.offers.map(o=>{
    const store=stores[o.shop];
    const mark=`<span aria-hidden="true" class="market-mark ${store.key}">${store.mark}</span>`;
    if (d.demo) return `<span class="market" title="${store.label} · демо">${mark}</span>`;
    const href=o.url || store.search+encodeURIComponent(d.name);
    const label=store.label+' · '+(o.url?'Карточка':'Поиск')+' · '+d.name;
    return `<a class="market" href="${escape(href)}" aria-label="${escape(label)}" title="${escape(label)}" target="_blank" rel="noopener noreferrer">${mark}</a>`;
  }).join('');
}
function details(d,catalog) {
  const {labels}=catalog;
  const specs=Object.entries(d.params).map(([k,v],i)=>`<div style="--step:${Math.min(i,8)}"><dt>${escape(labels[k] || k)}</dt><dd>${escape(v)}</dd></div>`).join('');
  const prices = allOffers(d).filter(o=>!d.guideRow || o.status!=='missing' || o.snapshot).map(o => {
    const condition = o.condition === 'used' ? 'б/у' : 'новый товар';
    const stamp = d.demo ? 'Демонстрационная цена' : o.status==='available' || o.status==='unavailable' ? 'Проверено '+date(o.checkedAt) : o.snapshotLabel || 'Цена не подтверждена';
    const failed=o.failedAttempt?`<small>Не удалось обновить · ${date(o.failedAttempt)}</small>`:'';
    const shop=o.url?`<a href="${escape(o.url)}" target="_blank" rel="noopener noreferrer">${escape(o.shop)} ↗</a>`:escape(o.shop);
    return `<div class="offer" title="${condition} · ${stamp}"><span>${shop}${o.condition === 'used' ? ' · б/у' : ''}</span><strong class="${o.amount == null?'absent':''}">${escape(offerText(o))}</strong>${!d.demo && (o.snapshot || o.status==='available' || o.status==='unavailable')?`<small>${escape(stamp)}</small>`:''}${failed}</div>`;
  }).join('');
  // Сохраняем авторство и отделяем субъективные впечатления от характеристик.
  // Отсутствие сведений о браке не является гарантией качества.
  // Если главное преимущество уже вынесено над списком, не повторяем
  // его ниже. Отдельная подсказка о покупке остаётся возле ограничений.
  const notes=[
    ['Перед выбором',d.feature && d.advice],
    ['Плюсы',(!d.feature || d.featureText) && d.pros],
    ['Минусы',d.cons],['Контроль качества',d.defects]
  ]
    .filter(([,v])=>v && v!=='Нет данных');
  return `<dl class="spec-list">${specs}</dl>
    ${d.editionNote?`<p class="edition-note">${escape(d.editionNote)}</p>`:''}
    ${notes.length?`<h3>Что учесть</h3><div class="notes">${notes.map(([h,v])=>`<div class="${h==='Минусы'?'downside':h==='Плюсы'?'benefit':''}"><strong>${h}</strong><p>${escape(v)}</p></div>`).join('')}</div>`:''}
    <h3>Цены и магазины</h3>
    <div class="prices">${prices || '<p class="verify">Подтверждённых цен нет. Кнопки открывают поиск по модели.</p>'}</div>
    <div class="markets">${marketLinks(d)}</div>`;
}

// И карточка, и панель читают одни и те же наборы выбранных устройств.
export function deviceActions(d,ctx) {
  return ctx.shared?'':[
    field('favorite',`Избранное · ${d.name}`,'heart',ctx.favorite.has(d.id)),
    field('compare',`Сравнение · ${d.name}`,'compare',ctx.compare.has(d.id)),
    field('kit',`Комплект · ${d.name}`,ctx.kit.has(d.id)?'added':'add',ctx.kit.has(d.id))
  ].join('');
}

function sketch(d) {
  // Подпись описывает только факты из записи, цвета схемы условны.
  const p=d.params;
  const facts = d.category==='mice' ? [p.weight,p.shape] : d.category==='audio'
    ? [p.linkType || p.connection, p.impedance] : [p.format,p.case || p.software];
  const summary=facts.filter(Boolean).join(' · ');
  return `${illustration(d)}<span class="sketch-label"><span>Схема</span><span title="${escape(summary)}">${escape(summary)}</span></span>`;
}
const priceText=price=>price.text || money(price.amount);
const priceNote=price=>[price.label,price.note].filter(Boolean).join(' · ');

// У короткой заметки есть конкретный заголовок. Если отдельного разбора
// нет, показываем основной плюс устройства или прежний совет по выбору.
function highlight(d) {
  const title=d.feature || 'Перед выбором';
  const text=d.feature ? d.featureText || d.pros : d.advice;
  if (!text) return '';
  return `<aside class="advice${d.feature?' feature':''}">${icon('book')}<div><strong>${escape(title)}</strong><p>${escape(text)}</p></div></aside>`;
}

// Оценка устройства в независимом тесте не определяет выгоду покупки в РФ.
const gradeLabel=d=>d.gradeScope==='device'?'Качество':'Качество / выгода';
export function panelContent(d,catalog) {
  const price=priceInfo(d);
  return `<div class="panel-heading">
      <span class="type">${escape(catalog.types[d.subtype])}${d.status==='candidate'?' · На проверке':''}</span>
      <h2 id="device-title">${escape(d.name)}</h2>
      ${d.revision && d.revision!==d.name?`<p class="revision">${escape(d.revision)}</p>`:''}
      ${d.warning?`<p class="warning-text">${escape(d.warning)}</p>`:''}
    </div>
    ${d.image?`<img class="panel-image" src="/tech/${escape(d.image)}" alt="${escape(d.name)}">`
      : `<div class="panel-diagram">${sketch(d)}</div>`}
    <div class="panel-metrics">
      <div><strong>${escape(priceText(price))}</strong><small>${escape(priceNote(price))}</small></div>
      <div class="panel-grade">${tier(d.tier)}<div>${gradeLabel(d)}<small>${escape(d.tierNote || 'Нет оценки')}</small></div></div>
    </div>
    ${highlight(d)}
    <div class="details"><h3>Характеристики</h3>${details(d,catalog)}</div>`;
}

// Два коротких параметра конкретной версии. Все остальные остаются в панели.
function highlights(d){
  const fields={
    mice:['weight','sensor','shape','connection'],
    keys:['format','rt','actuation','software','connection'],
    mech:['format','software','mount','connection'],
    audio:['connection','impedance','codec','chip','driver','pattern']
  };
  return (fields[d.category] || []).map(k=>d.params?.[k])
    .filter(v=>v && String(v).length<=35).slice(0,2)
    .map(v=>'<span>'+escape(String(v).replace(/(\d)г$/,'$1 г'))+'</span>').join('');
}
export function card(d, ctx) {
  const title=escape(d.name);
  const attrs='type="button" data-action="expand" aria-controls="device-panel" aria-haspopup="dialog"';
  const price=priceInfo(d);
  const type=ctx.catalog.types[d.subtype];
  const mark = d.demo ? (ctx.mixed?'Демо':'') : (d.status==='candidate'?'На проверке':'');
  const actions=deviceActions(d,ctx);
  const photo=d.image
    ? `<button class="photo-box" ${attrs} aria-label="Подробности · ${title}"><img src="/tech/${escape(d.image)}" alt="${title}" loading="lazy" decoding="async"></button>`
    : `<div class="diagram">
        <button class="photo-box guide-summary${d.category==='audio'?' audio-summary':''}" ${attrs} aria-label="Характеристики · ${title}">${sketch(d)}</button>
      </div>`;
  // Длинное уточнение об отличии версии остаётся доступным в панели.
  // В карточке оно помечено короткой ссылкой на уточнение, дата видна всегда.
  const caption=priceNote(price);
  const short=price.label==='Ориентир гида' && price.note?.includes(' · ') && /^\d{2}\.\d{4}/.test(price.note)
    ? price.label+' · '+price.note.split(' · ')[0]+'*' : caption;
  return `<article class="entry" data-id="${escape(d.id)}" data-type="${escape(d.subtype)}" data-tier="${escape(d.tier)}"><div class="record">
    ${photo}
    <button class="model-button" ${attrs}>
      <span class="name-stack">
        <span class="type">${escape(type)}${mark?`<span class="review-state">${mark}</span>`:''}</span>
        <strong>${title}</strong>
        ${d.warning?`<small class="warning-text">${escape(d.warning)}</small>`:''}
      </span>
    </button>
    <div class="highlights">${highlights(d)}</div>
    <div class="card-metrics">
      <div class="price${price.maxAmount?' range':''}">${escape(priceText(price))}<small title="${escape(caption)}">${escape(short)}</small></div>
      <div class="grade" title="${escape(d.tierNote || 'Нет оценки')}" aria-label="${gradeLabel(d)} · ${escape(d.tier || 'Нет оценки')}">${tier(d.tier)}<span>${gradeLabel(d)}</span></div>
    </div>
    <div class="markets" aria-label="Площадки">${marketLinks(d)}</div>
    <div class="actions">${actions}<button class="control more" ${attrs} title="Подробности" aria-label="Подробности · ${title}"><span>Подробнее</span>${icon('arrow')}</button></div>
    </div></article>`;
}
export function listing(items,ctx) {
  return `<div class="column-head" aria-hidden="true"><span>Модель</span><span>Характеристики</span><span>Оценка</span><span>Цена и источник</span><span>Магазины</span></div><div class="device-grid">${items.map(d=>card(d,ctx)).join('')}</div>`;
}
export function comparison(items,catalog) {
  const dataRow=(label,fn)=>`<tr><th scope="row">${escape(label)}</th>${items.map(d=>`<td>${fn(d)}</td>`).join('')}</tr>`;
  const keys=[...new Set(items.flatMap(d=>Object.keys(d.params)))];
  const rows=[
    dataRow('Версия',d=>escape(d.revision)),
    ...keys.map(k=>dataRow(catalog.labels[k],d=>escape(d.params[k] || 'Нет данных'))),
    dataRow(items.some(d=>d.gradeScope==='device')?'Оценка':'Качество / выгода',d=>tier(d.tier)+(d.tierNote?`<small class="grade-source">${escape(d.tierNote)}</small>`:'')),
    dataRow('Цена в каталоге',d=>escape(priceText(priceInfo(d)))+' · '+escape(priceNote(priceInfo(d)))),
    dataRow('Новый товар от',d=>money(minimum(d))),dataRow('Б/у от',d=>money(minimum(d,'used'))),
    ...[...new Set(items.flatMap(d=>allOffers(d).map(o=>o.shop)))].map(shop=>
      dataRow(shop+(shop==='Авито'?' · б/у':''),d=>{
        const offer=allOffers(d).find(o=>o.shop===shop);
        return offer?offerText(offer):'Нет данных';
      })),
    ...(items.some(d=>d.feature)?[dataRow('Особенность',d=>d.feature
      ? `<strong>${escape(d.feature)}</strong>${d.featureText?' — '+escape(d.featureText):''}` : '—')]:[]),
    ...(items.some(d=>d.advice)?[dataRow('Перед выбором',d=>escape(d.advice || '—'))]:[]),
    dataRow('Плюсы',d=>escape(d.pros || 'Нет данных')), dataRow('Минусы',d=>escape(d.cons || 'Нет данных')),dataRow('Брак',d=>escape(d.defects || 'Нет данных'))
  ].join('');
  return `<div class="inline-actions">${button('clear-compare','Очистить сравнение')}</div><div class="comparison" tabindex="0" role="region" aria-label="Таблица сравнения"><table><thead><tr><th scope="col">Модель</th>${items.map(d=>`<th scope="col" data-id="${d.id}"><div class="compare-name">${escape(d.name)}<button data-action="compare" class="control" title="Убрать" aria-label="Убрать ${escape(d.name)}">${icon('remove')}</button></div></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function kitBar(items,shared) {
  const prices=items.map(d=>minimum(d));
  const unknown=prices.filter(v=>v==null).length;
  const demo=items.some(d=>d.demo);
  // Суммируем границы отдельно. Диапазон из старого гида всегда остаётся в
  // строке ориентира и никогда не попадает в сумму известных магазинных цен.
  const estimates=items.map(priceInfo);
  const low=estimates.reduce((sum,p)=>sum+p.amount,0);
  const high=estimates.reduce((sum,p)=>sum+(p.maxAmount || p.amount),0);
  const range=low===high ? money(low) : rubles.format(low)+'–'+money(high);
  const estimate=!demo && unknown && estimates.every(p=>Number.isFinite(p.amount))
    ? `<p class="hint">Ориентир комплекта · ${range}</p>` : '';
  const label=unknown?'Сумма известных цен':demo?'Демо · итого от':'Итого от';
  const total=unknown===items.length?'Нет данных':money(prices.reduce((a,b)=>a+(b??0),0));
  return `<section class="panel"><div class="kit-bar"><div><p class="hint">${label}</p><p class="kit-total">${total}</p>${unknown?`<p class="hint">Без текущей цены: ${unknown} из ${items.length}</p>`:''}${estimate}</div>${shared?'':button('share','Скопировать ссылку','primary')}</div><input id="share-link" aria-label="Ссылка на комплект" class="input share-field" hidden readonly></section>`;
}
