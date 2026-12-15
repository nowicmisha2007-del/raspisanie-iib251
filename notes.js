// Заметки · localStorage notes_v1 · формат {id,title,text,color,pinned,updated}
const KEY='notes_v1';
const COLORS=['#5b7fff','#34d399','#fb923c','#f87171','#a78bfa','#facc15'];
let notes=[],query='',curId=null,saveTimer=null;
try{notes=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){notes=[]}
function save(){localStorage.setItem(KEY,JSON.stringify(notes))}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function hl(s,q){ // подсветка совпадений поиска
  if(!q)return esc(s);
  const i=s.toLowerCase().indexOf(q.toLowerCase());
  if(i<0)return esc(s);
  return esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length));
}
function fmtDate(ts){
  const d=new Date(ts),n=new Date();
  const p=x=>String(x).padStart(2,'0');
  if(d.toDateString()===n.toDateString())return 'сегодня, '+p(d.getHours())+':'+p(d.getMinutes());
  return p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear();
}
const $=id=>document.getElementById(id);
function render(){
  const list=$('list');
  $('hdrCount').textContent=notes.length?notes.length+' '+(notes.length%10===1&&notes.length%100!==11?'заметка':(notes.length%10>=2&&notes.length%10<=4&&(notes.length%100<10||notes.length%100>=20)?'заметки':'заметок')):'пусто';
  const q=query.trim().toLowerCase();
  let arr=notes.filter(n=>!q||n.title.toLowerCase().includes(q)||n.text.toLowerCase().includes(q));
  if(!arr.length){
    list.innerHTML='<div class="empty"><b>'+(q?'Ничего не найдено':'Заметок пока нет')+'</b>'+(q?'Попробуйте другой запрос':'Нажмите «+», чтобы создать первую')+'</div>';
    return;
  }
  arr.sort((a,b)=>(b.pinned-a.pinned)||(b.updated-a.updated));
  const pinned=arr.filter(n=>n.pinned),rest=arr.filter(n=>!n.pinned);
  let html='',i=0;
  const card=n=>{
    return '<div class="card" style="--i:'+(i++)+'" data-id="'+n.id+'">'+
      '<button class="pinbtn'+(n.pinned?' on':'')+'" data-pin="'+n.id+'" title="Закрепить"><svg viewBox="0 0 24 24" fill="'+(n.pinned?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5.8l2.2 3.2H6.8z"/></svg></button>'+
      '<div class="top"><span class="cdot" style="background:'+n.color+'"></span><h3>'+(hl(n.title,q)||'<span style="color:var(--mut)">Без заголовка</span>')+'</h3></div>'+
      (n.text?'<p>'+hl(n.text.split('\n')[0],q)+'</p>':'')+
      '<div class="date">'+fmtDate(n.updated)+'</div></div>';
  };
  if(pinned.length){html+='<div class="sect">Закреплённые</div>'+pinned.map(card).join('')}
  if(rest.length){if(pinned.length)html+='<div class="sect" style="margin-top:10px">Все заметки</div>';html+=rest.map(card).join('')}
  list.innerHTML=html;
}
$('list').addEventListener('click',e=>{
  const pin=e.target.closest('[data-pin]');
  if(pin){const n=notes.find(x=>x.id===pin.dataset.pin);if(n){n.pinned=!n.pinned;n.updated=Date.now();save();render()}return}
  const card=e.target.closest('.card[data-id]');
  if(card)openEditor(card.dataset.id);
});
$('q').addEventListener('input',e=>{query=e.target.value;render()});
$('fab').onclick=()=>openEditor(null);

// ---- Редактор ----
function openEditor(id){
  curId=id;
  const n=id?notes.find(x=>x.id===id):null;
  const ed=document.createElement('div');ed.id='editor';
  ed.innerHTML=
    '<div class="ehead">'+
      '<button class="iconbtn" id="eBack"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>'+
      '<span id="saveState">Сохранено</span>'+
    '</div>'+
    '<input id="eTitle" placeholder="Заголовок" autocomplete="off">'+
    '<textarea id="eText" placeholder="Текст заметки…"></textarea>'+
    '<div class="etools"><div class="inner">'+
      '<div class="palette">'+COLORS.map(c=>'<button data-c="'+c+'" style="background:'+c+'" title="Метка"></button>').join('')+'</div>'+
      '<div class="act">'+
        '<button class="iconbtn" id="ePin" title="Закрепить"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5.8l2.2 3.2H6.8z"/></svg></button>'+
        '<button class="iconbtn" id="eDel" title="Удалить"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>'+
      '</div>'+
    '</div></div>';
  document.body.appendChild(ed);
  const t=ed.querySelector('#eTitle'),x=ed.querySelector('#eText');
  let color=n?n.color:COLORS[0],pinned=n?!!n.pinned:false;
  if(n){t.value=n.title;x.value=n.text}
  function paint(){
    ed.querySelectorAll('.palette button').forEach(b=>b.classList.toggle('on',b.dataset.c===color));
    const pb=ed.querySelector('#ePin');pb.style.color=pinned?'var(--acc)':'';
    pb.querySelector('svg').setAttribute('fill',pinned?'currentColor':'none');
  }
  paint();
  ed.querySelector('.palette').onclick=e=>{const b=e.target.closest('[data-c]');if(b){color=b.dataset.c;paint();touch()}};
  ed.querySelector('#ePin').onclick=()=>{pinned=!pinned;paint();touch()};
  function touch(){
    let note=notes.find(v=>v.id===curId);
    if(!note){note={id:Date.now()+''+Math.floor(Math.random()*99),title:'',text:'',color:COLORS[0],pinned:false,updated:Date.now()};notes.push(note);curId=note.id}
    note.title=t.value;note.text=x.value;note.color=color;note.pinned=pinned;note.updated=Date.now();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{save();const s=ed.querySelector('#saveState');if(s){s.classList.add('show');setTimeout(()=>s.classList.remove('show'),1400)}},500);
  }
  t.addEventListener('input',touch);x.addEventListener('input',touch);
  ed.querySelector('#eBack').onclick=()=>{clearTimeout(saveTimer);save();ed.remove();render()};
  ed.querySelector('#eDel').onclick=()=>{
    const idx=notes.findIndex(v=>v.id===curId);if(idx<0){ed.remove();return}
    const removed=notes.splice(idx,1)[0];save();clearTimeout(saveTimer);ed.remove();render();
    toast('Заметка удалена',()=>{notes.splice(Math.min(idx,notes.length),0,removed);save();render()});
  };
  if(!id)t.focus();else x.focus();
}

// ---- Тост с отменой ----
let toastTimer=null;
function toast(msg,onUndo){
  document.querySelectorAll('.toast').forEach(t=>t.remove());clearTimeout(toastTimer);
  const el=document.createElement('div');el.className='toast';
  el.innerHTML='<span>'+esc(msg)+'</span><button>Отменить</button>';
  el.querySelector('button').onclick=()=>{onUndo();el.remove()};
  document.body.appendChild(el);
  toastTimer=setTimeout(()=>el.remove(),5000);
}

// ---- Тема (общий ключ с расписанием) ----
const THEME_KEY='rasp_theme';let theme=localStorage.getItem(THEME_KEY)||'dark';
function applyTheme(){document.body.classList.toggle('light',theme==='light');
  document.querySelector('meta[name="theme-color"]').content=theme==='light'?'#f6f7f9':'#0a0c10'}
$('btnTheme').onclick=function(){theme=theme==='dark'?'light':'dark';localStorage.setItem(THEME_KEY,theme);applyTheme()};
applyTheme();
render();