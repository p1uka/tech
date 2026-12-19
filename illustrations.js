// Схемы показывают формат и тип устройства, без логотипов и вымышленных фотографий.
// Один экземпляр каждого рисунка размещается внутри страницы. Все карточки и панель
// ссылаются на него через <use>, поэтому при поиске не приходится пересобирать клавиши.
const repeat = n => Array(n).fill(1);
function keyboard(size) {
  const full = size === '100', compact = size === '1800';
  const navigation = full || size === '80';
  const rightColumn = size === '65' || size === '75';
  const functionRow = !['60','65'].includes(size);
  const numberPad = full || compact;
  const start = functionRow ? 1.4 : 0;
  const width = full ? 23 : compact ? 19.5 : navigation ? 18.5 : rightColumn ? 16.25 : 15;
  const height = 5 + start;
  const keys = [];
  // Единица здесь — ширина буквенной клавиши. Отступ по Y оставляет место
  // под боковую грань колпачка, Enter и пробел выделяются цветом.
  function key(x, y, w=1, accent=false, h=1) {
    const length = w*16 - 2.4, depth = h*16 - 2.9;
    keys.push(`<g transform="translate(${x*16+1.2} ${y*16+1})">
      <rect y="2" width="${length}" height="${depth}" rx="2.4" fill="#141728" opacity=".8"/>
      <rect width="${length}" height="${depth}" rx="2.4" fill="${accent?'currentColor':'url(#cap)'}" stroke="#fff" stroke-opacity=".46" stroke-width=".65"/>
      <path d="M2.6 2h${length-5.2}" stroke="#fff" opacity=".3" stroke-linecap="round"/>
    </g>`);
  }
  function row(y, widths, x=0, highlighted=[]) {
    widths.forEach((w,i) => { key(x,y,w,highlighted.includes(i)); x+=w; });
  }
  if (functionRow) {
    key(0,0,1,true);
    for(let i=0;i<3;i++) row(0,repeat(4),2+i*4.5);
    if(navigation) row(0,repeat(3),15.5);
    if(rightColumn) key(15.25,0);
    if(numberPad) row(0,repeat(4),width-4);
  }
  row(start,[...repeat(13),2],0,[13]);
  row(start+1,[1.5,...repeat(12),1.5]);
  row(start+2,[1.75,...repeat(11),2.25],0,[12]);
  if(rightColumn || compact) {
    row(start+3,[2.25,...repeat(10),1.75,1],0,[12]);
    row(start+4,[1.25,1.25,1.25,6.25,1,1,1,1,1,1],0,[3,7,8,9]);
    if(rightColumn) for(let j=0;j<4;j++) key(15.25,start+j);
  } else {
    row(start+3,[2.25,...repeat(10),2.75]);
    row(start+4,[1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25],0,[3]);
  }
  if(navigation) {
    row(start,repeat(3),15.5);
    row(start+1,repeat(3),15.5);
    key(16.5,start+3,1,true);
    row(start+4,repeat(3),15.5,[0,1,2]);
  }
  if(numberPad) {
    // В формате 1800 стрелки стоят теснее, справа остаются три столбца цифр.
    const left=width-4;
    row(start,repeat(4),left);
    for(let i=1;i<=3;i++) row(start+i,repeat(3),left);
    key(width-1,start+1,1,false,2);
    key(width-1,start+3,1,true,2);
    row(start+4,compact?[1,1]:[2,1],compact?left+1:left);
  }
  const w=width*16+15, h=height*16+15;
  const scale=Math.min(314/w,110/h);
  return `<g transform="translate(180 78) rotate(-6) skewX(5) scale(${scale} ${scale*.91}) translate(${-w/2} ${-h/2})">
    <rect y="5" width="${w}" height="${h}" rx="9" fill="#242037" stroke="currentColor" stroke-opacity=".55"/>
    <rect width="${w}" height="${h}" rx="9" fill="url(#rim)" stroke="currentColor" stroke-width="1.5"/>
    <rect x="4" y="4" width="${w-8}" height="${h-8}" rx="6" fill="#181827" fill-opacity=".72"/>
    <g transform="translate(7.5 7)">${keys.join('')}</g>
  </g>`;
}

function mouse(ergo){
  const body=ergo
    ? 'M174 11C207 9 217 30 219 64C221 90 241 115 211 137C179 160 128 143 129 105C130 92 141 82 139 63C138 36 148 15 174 11Z'
    : 'M180 11C214 11 222 31 221 58C219 89 232 106 217 130C201 155 159 155 143 130C128 106 141 89 139 58C138 31 146 11 180 11Z';
  return `<g transform="rotate(18 180 80)" stroke-linejoin="round" stroke-linecap="round">
    <path d="${body}" fill="url(#body)" stroke="currentColor" stroke-width="1.5"/>
    <path d="M140 68Q178 80 220 65 M180 12V73" fill="none" stroke="#18162d" stroke-width="2.5"/>
    <path d="M141 71Q178 82 220 68 M182 13V36" fill="none" stroke="currentColor" opacity=".74"/>
    <rect x="171" y="26" width="18" height="39" rx="8" fill="#19182b" stroke="#fff" stroke-opacity=".45"/>
    <rect x="175" y="31" width="10" height="25" rx="5" fill="currentColor"/>
    <path d="M175 36h10m-10 5h10m-10 5h10m-10 5h10" stroke="#19182b" opacity=".55"/>
    <path d="M137 52Q137 58 138 65 M138 73l-1 11" stroke="currentColor" stroke-width="2.8" fill="none"/>
    <path d="M152 31C156 22 164 19 168 19 M214 123Q207 137 192 140" stroke="white" opacity=".55" fill="none" stroke-width="1.8"/>
    <path d="M168 127q13 5 25-1" stroke="currentColor" stroke-width="2.2" fill="none"/>
  </g>`;
}

function headphones(mic) {
  const cup=`<path d="M-5-26Q-20-24-20-4V9Q-19 27-4 28" stroke="currentColor" stroke-width="4" fill="url(#body)"/>
    <rect x="-7" y="-31" width="24" height="63" rx="10" fill="url(#body)" stroke="currentColor" stroke-width="1.6"/>
    <rect x="5" y="-30" width="17" height="60" rx="8" fill="url(#rim)" stroke="#fff" stroke-opacity=".52"/>
    <rect x="9" y="-23" width="11" height="46" rx="6" fill="#1e1b31" opacity=".7"/>`;
  return `<g transform="rotate(-12 180 80)" fill="none" stroke-linecap="round">
    <path d="M118 94V73C118-4 242-4 242 73V94" stroke="currentColor" stroke-width="6"/>
    <path d="M122 91V73C122 2 238 2 238 73V91" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
    <path d="M125 46C147 6 214 6 235 46" stroke="url(#rim)" stroke-width="15"/>
    <path d="M124 41C145 3 214 3 236 41" stroke="currentColor" stroke-width="1.7"/>
    <g transform="translate(127 108) rotate(-16)">${cup}</g>
    <g transform="translate(233 108) scale(-1 1) rotate(-16)">${cup}</g>
    ${mic?'<path d="M114 116Q120 145 171 145" stroke="currentColor" stroke-width="4"/><rect x="159" y="140" width="24" height="10" rx="5" fill="url(#cap)" stroke="currentColor"/>':''}
  </g>`;
}

function earphones(wireless){
  const bud=`<path d="M10 5C42-18 59 3 43 23L27 36Z" fill="url(#rim)" stroke="currentColor"/>
    <path d="M38 5Q55-8 58 10Q58 26 41 25Z" fill="url(#cap)" stroke="currentColor"/>
    <path d="M-20 1C-11-33 32-32 31 4C29 32 19 44-3 40C-25 34-28 20-20 1Z" fill="url(#body)" stroke="currentColor" stroke-width="1.6"/>
    <path d="M-12 1C-5-17 16-23 23-3C29 15 9 39-5 29C-15 23-17 13-12 1Z" fill="url(#rim)" stroke="#fff" stroke-opacity=".56"/>
    <circle cx="4" cy="8" r="4" fill="currentColor"/>
    ${wireless?'':'<path d="M-4-18C-7-60-69-30-52 9C-42 33-27 56-23 98" fill="none" stroke="currentColor" stroke-opacity=".74" stroke-width="3"/>'}`;
  return `<g transform="translate(114 70) rotate(-28)">${bud}</g><g transform="translate(246 76) scale(-1 1) rotate(-24)">${bud}</g>`;
}

// Разные размеры клавиатур используют общую сетку. Неизвестный формат
// оставляем без процентов в подписи, рисунок носит справочный характер.
const formats=['60','65','75','80','1800','100'];
export function drawingLibrary() {
  const drawings={
    mouse:mouse(false),ergo:mouse(true),headset:headphones(true),
    over:headphones(false),iem:earphones(false),tws:earphones(true),
    ...Object.fromEntries(formats.map(f=>['kb'+f,keyboard(f)]))
  };
  return `<svg class="drawing-library" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="cap" x1="0" y1="0" x2=".28" y2="1">
        <stop stop-color="#f8f6ff" stop-opacity=".87"/><stop offset="1" stop-color="#a7a5c5" stop-opacity=".65"/>
      </linearGradient>
      <linearGradient id="rim" x1="0" y1="0" x2=".82" y2=".92">
        <stop stop-color="#f1ecff" stop-opacity=".81"/><stop offset=".46" stop-color="#797995" stop-opacity=".74"/><stop offset="1" stop-color="#343148"/>
      </linearGradient>
      <radialGradient id="body" cx=".28" cy=".2" r=".78">
        <stop stop-color="#edebff" stop-opacity=".8"/><stop offset=".55" stop-color="#9289aa" stop-opacity=".85"/><stop offset="1" stop-color="#323249"/>
      </radialGradient>
      ${Object.entries(drawings).map(([id,shape])=>`<symbol id="scheme-${id}" viewBox="0 0 360 160">${shape}</symbol>`).join('')}
    </defs>
  </svg>`;
}
export function illustration(d) {
  const p=d.params;
  let shape = d.subtype;
  if (['mechanical','he'].includes(shape)) {
    const f=parseInt(p.format,10);
    shape='kb'+(f===64 ? '65' : formats.includes(String(f)) ? f : '75');
  } else if (shape==='mouse' && /эргоном/i.test(p.shape)) shape='ergo';
  else if (shape==='iem' && /bluetooth|беспровод/i.test(p.connection)) shape='tws';
  if (!/^(?:kb\d+|mouse|ergo|over|headset|iem|tws)$/.test(shape)) return '';
  const tint=[...d.id].reduce((sum,c)=>sum+c.charCodeAt(0),0)%5;
  return `<svg class="sketch tint-${tint}" aria-hidden="true" viewBox="0 0 360 160"><use href="#scheme-${shape}"/></svg>`;
}
