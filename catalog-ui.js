const paths = {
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
  Ozon: {label:'Ozon', key:'ozon', mark:'OZON', search:'https://www.ozon.ru/search/?text='},
  Wildberries: {label:'Wildberries', key:'wb', mark:'WB', search:'https://www.wildberries.ru/catalog/0/search.aspx?search='},
  DNS: {label:'DNS', key:'dns', mark:'DNS', search:'https://www.dns-shop.ru/search/?q='},
  Авито: {label:'Авито', key:'avito', mark:'<i></i><i></i><i></i><i></i>', search:'https://www.avito.ru/rossiya?q='},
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
    const shop=allOffers(d).find(o=>o.status==='available' && o.condition==='new' && o.amount===live).shop;
    const note=best && best.snapshot<live?`Снимок ${best.shop}: ${money(best.snapshot)} · ${best.snapshotLabel}`:null;
    return {amount:live,label:d.demo?'Новая от · демо':'Новая от · '+shop,note};
  }
  if (best) {
    return {amount:best.snapshot,label:best.shop+' · снимок',note:best.snapshotLabel};
  }
  if (d.guidePrice) return {amount:d.guidePrice.amount,label:'Ориентир гида',note:d.guidePrice.label};
  return {amount:null,label:'Новая от'};
}
export const displayAmount = d => priceInfo(d).amount;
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
function details(d,labels) {
  const specs=Object.entries(d.params).map(([k,v])=>`<div><dt>${escape(labels[k] || k)}</dt><dd>${escape(v)}</dd></div>`).join('');
  const prices = allOffers(d).map(o => {
    const condition = o.condition === 'used' ? 'б/у' : 'новый товар';
    const stamp = d.demo ? 'Демонстрационная цена' : o.status==='available' || o.status==='unavailable' ? 'Проверено '+date(o.checkedAt) : o.snapshotLabel || 'Цена не подтверждена';
    const failed=o.failedAttempt?`<small>Не удалось обновить · ${date(o.failedAttempt)}</small>`:'';
    const shop=o.url?`<a href="${escape(o.url)}" target="_blank" rel="noopener noreferrer">${escape(o.shop)} ↗</a>`:escape(o.shop);
    return `<div class="offer" title="${condition} · ${stamp}"><span>${shop}${o.condition === 'used' ? ' · б/у' : ''}</span><strong class="${o.amount == null?'absent':''}">${escape(offerText(o))}</strong>${!d.demo && (o.snapshot || o.status==='available' || o.status==='unavailable')?`<small>${escape(stamp)}</small>`:''}${failed}</div>`;
  }).join('');
  const related=(d.relatedOffers || []).map(o=>`<p class="verify"><a href="${escape(o.url)}" target="_blank" rel="noopener noreferrer">${escape(o.shop)} · ${money(o.amount)} ↗</a> · ${escape(o.note)}</p>`).join('');
  const notes = [['+ Плюсы',d.pros || 'Нет данных'],['− Минусы',d.cons || 'Нет данных'],['Брак',d.defects || 'Нет данных']];
  const credit=d.photoLicense?` · <a href="${escape(d.photoLicense.source)}" target="_blank" rel="noopener noreferrer">Источник фото</a> · <a href="${escape(d.photoLicense.url)}" target="_blank" rel="noopener noreferrer">${escape(d.photoLicense.name)}</a> · уменьшено, WebP`:'';
  return `<dl class="spec-list">${specs}</dl><div class="prices">${prices}</div>${related}<div class="notes">${notes.map(([h,v])=>`<div><strong>${h}</strong><p>${escape(v)}</p></div>`).join('')}</div>${credit?`<p class="verify">${escape(d.photoCredit)}${credit}</p>`:''}
    ${d.demo?'':`<p class="verify">${escape(d.revision)}${d.guidePick?' · Выбор гида: '+escape(d.guidePick):''} · Проверено ${date(d.checkedAt)}${d.reviewAuthor?' · Источник: '+escape(d.reviewAuthor):''}${d.photoCredit && !d.photoLicense?' · Фото: '+escape(d.photoCredit):''}${d.productUrl?` · <a href="${escape(d.productUrl)}" target="_blank" rel="noopener noreferrer">${d.productUrl.includes('linsoul.com/')?'У дистрибьютора':'У производителя'}</a>`:''}</p>`}`;
}
export function card(d, ctx) {
  const expanded=ctx.expanded.has(d.id);
  const title=escape(d.name);
  const attrs=`data-action="expand" aria-controls="details-${d.id}" aria-expanded="${expanded}"`;
  const price=priceInfo(d);
  const type=ctx.catalog.types[d.subtype];
  const mark = d.demo ? (ctx.mixed?' · Демо':'') : (d.status==='candidate'?' · На проверке':'');

  const actions=ctx.shared?'':[
    field('favorite',`Избранное · ${d.name}`,'heart',ctx.favorite.has(d.id)),
    field('compare',`Сравнение · ${d.name}`,'compare',ctx.compare.has(d.id)),
    field('kit',`Комплект · ${d.name}`,ctx.kit.has(d.id)?'added':'add',ctx.kit.has(d.id))
  ].join('');
  const photoLabel=escape(d.photoLabel || 'Фото производителя');
  // У моделей без локального фото показываем две характеристики прямо в сетке.
  // В сравнении и раскрытой карточке используются те же значения из каталога.
  const highlights=d.subtype==='headset' ? ['connection','microphone'] : ['connection','driver'];
  const photo=d.image
    ? `<button class="photo-box" ${attrs} aria-label="Подробности · ${title}"><img src="/tech/${escape(d.image)}" alt="${title}"></button>`
    : d.category==='audio' && highlights.every(k=>d.params[k])
    ? `<div class="photo-box audio-summary">
        <dl>${highlights.map(k=>`<div><dt>${escape(ctx.catalog.labels[k])}</dt><dd>${escape(d.params[k])}</dd></div>`).join('')}</dl>
        <a href="${escape(d.photoUrl || d.productUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${photoLabel} · ${title}">${photoLabel} ↗</a>
      </div>`
    : `<a class="photo-box official-photo" href="${escape(d.photoUrl || d.productUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${photoLabel} · ${title}"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="12" cy="12.5" r="3.5"/></svg><span>${photoLabel} ↗</span></a>`;
  return `<article class="entry" data-id="${d.id}" data-type="${escape(d.subtype)}" data-tier="${escape(d.tier)}"><div class="record">
    ${photo}
    <button class="model-button" ${attrs}><span class="name-stack"><span class="type">${escape(type+mark)}</span><strong>${title}</strong>${d.warning?`<small class="warning-text">${escape(d.warning)}</small>`:''}</span></button>
    <div class="card-metrics"><div class="price">${money(price.amount)}<small>${escape(price.label)}${price.note?' · '+escape(price.note):''}</small></div>
    <div class="grade" aria-label="Качество / выгода: ${escape(d.tier || 'Нет оценки')}">${tier(d.tier)}<span>Качество / выгода${d.tierNote?`<small>${escape(d.tierNote)}</small>`:''}</span></div></div>
    <div class="markets" aria-label="Площадки">${marketLinks(d)}</div>
    <div class="actions">${actions}<button type="button" class="control more" ${attrs} title="Подробности" aria-label="Подробности · ${title}">${icon('chevron')}</button></div>
    </div><div id="details-${d.id}" class="drawer" data-open="${expanded}" ${expanded?'':'inert'}><div class="drawer-clip"><div class="details">${details(d,ctx.catalog.labels)}</div></div></div></article>`;
}
export function listing(items,ctx) {
  return `<div class="device-grid">${items.map(d=>card(d,ctx)).join('')}</div>`;
}
export function comparison(items,catalog) {
  const dataRow=(label,fn)=>`<tr><th scope="row">${escape(label)}</th>${items.map(d=>`<td>${fn(d)}</td>`).join('')}</tr>`;
  const keys=[...new Set(items.flatMap(d=>Object.keys(d.params)))];
  const rows=[
    dataRow('Версия',d=>escape(d.revision)),
    ...keys.map(k=>dataRow(catalog.labels[k],d=>escape(d.params[k] || 'Нет данных'))),
    dataRow('Качество / выгода',d=>tier(d.tier)+(d.tierNote?`<small class="grade-source">${escape(d.tierNote)}</small>`:'')),
    dataRow('Цена в каталоге',d=>money(priceInfo(d).amount)+' · '+escape(priceInfo(d).label)),
    dataRow('Новая от',d=>money(minimum(d))),dataRow('Б/у от',d=>money(minimum(d,'used'))),
    ...[...new Set(items.flatMap(d=>allOffers(d).map(o=>o.shop)))].map(shop=>
      dataRow(shop+(shop==='Авито'?' · б/у':''),d=>{
        const offer=allOffers(d).find(o=>o.shop===shop);
        return offer?offerText(offer):'Нет данных';
      })),
    dataRow('Плюсы',d=>escape(d.pros || 'Нет данных')), dataRow('Минусы',d=>escape(d.cons || 'Нет данных')),dataRow('Брак',d=>escape(d.defects || 'Нет данных'))
  ].join('');
  return `<div class="inline-actions">${button('clear-compare','Очистить сравнение')}</div><div class="comparison" tabindex="0" role="region" aria-label="Таблица сравнения"><table><thead><tr><th scope="col">Модель</th>${items.map(d=>`<th scope="col" data-id="${d.id}"><div class="compare-name">${escape(d.name)}<button data-action="compare" class="control" title="Убрать" aria-label="Убрать ${escape(d.name)}">${icon('remove')}</button></div></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function kitBar(items,shared) {
  const prices=items.map(d=>minimum(d));
  const unknown=prices.filter(v=>v==null).length;
  const demo=items.some(d=>d.demo);
  const estimates=items.map(displayAmount);
  const estimate=!demo && unknown && estimates.every(Number.isFinite)
    ? `<p class="hint">Ориентир комплекта · ${money(estimates.reduce((a,b)=>a+b,0))}</p>` : '';
  const label=unknown?'Сумма известных цен':demo?'Демо · итого от':'Итого от';
  const total=unknown===items.length?'Нет данных':money(prices.reduce((a,b)=>a+(b??0),0));
  return `<section class="panel"><div class="kit-bar"><div><p class="hint">${label}</p><p class="kit-total">${total}</p>${unknown?`<p class="hint">Без текущей цены: ${unknown} из ${items.length}</p>`:''}${estimate}</div>${shared?'':button('share','Скопировать ссылку','primary')}</div><input id="share-link" aria-label="Ссылка на комплект" class="input share-field" hidden readonly></section>`;
}
