// База · localStorage base_v1 · формат {items:[{id,title,text,cat,updated}],cats:[string]}
const KEY='base_v1';
let db={items:[],cats:[]},query='',activeCat=null,saveTimer=null;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.items))db=s}catch(e){}
function save(){localStorage.setItem(KEY,JSON.stringify(db))}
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
function plural(n,f){const a=n%10,b=n%100;if(a===1&&b!==11)return f[0];if(a>=2&&a<=4&&(b<10||b>=20))return f[1];return f[2]}
const $=id=>document.getElementById(id);

// ---- Чипы категорий ----
function renderChips(){
  const el=$('chips');
  let html='<button class="chip'+(activeCat===null?' on':'')+'" data-cat="">Все</button>';
  db.cats.forEach(c=>{html+='<button class="chip'+(activeCat===c?' on':'')+'" data-cat="'+esc(c)+'">'+esc(c)+'</button>'});
  html+='<button class="chip" id="addCat" title="Новая категория">+ Категория</button>';
  el.innerHTML=html;
}
$('chips').addEventListener('click',e=>{
  if(e.target.id==='addCat'){
    const name=(prompt('Название категории:')||'').trim();
    if(name&&!db.cats.includes(name)){db.cats.push(name);save()}
    renderChips();return;
  }
  const b=e.target.closest('[data-cat]');
  if(!b)return;
  activeCat=b.dataset.cat||null;
  renderChips();render();
});

// ---- Список ----
function render(){
  const list=$('list');
  $('hdrCount').textContent=db.items.length?db.items.length+' '+plural(db.items.length,['запись','записи','записей']):'пусто';
  const q=query.trim().toLowerCase();
  let arr=db.items.filter(it=>(activeCat===null||it.cat===activeCat)&&(!q||it.title.toLowerCase().includes(q)||it.text.toLowerCase().includes(q)));
  if(!arr.length){
    list.innerHTML='<div class="empty"><b>'+(q?'Ничего не найдено':'В базе пока пусто')+'</b>'+(q?'Попробуйте другой запрос':'Нажмите «+», чтобы добавить первую запись')+'</div>';
    return;
  }
  arr.sort((a,b)=>b.updated-a.updated);
  list.innerHTML=arr.map((it,i)=>{
    return '<div class="card" style="--i:'+i+'" data-id="'+it.id+'">'+
      '<div class="top">'+(it.cat?'<span class="cat-tag">'+hl(it.cat,q)+'</span>':'')+
      '<h3>'+(hl(it.title,q)||'<span style="color:var(--mut)">Без заголовка</span>')+'</h3></div>'+
      (it.text?'<p>'+hl(it.text.split('\n')[0],q)+'</p>':'')+
      '<div class="date">'+fmtDate(it.updated)+'</div></div>';
  }).join('');
}
$('list').addEventListener('click',e=>{
  const card=e.target.closest('.card[data-id]');
  if(card)openEditor(card.dataset.id);
});
$('q').addEventListener('input',e=>{query=e.target.value;render()});
$('fab').onclick=()=>openEditor(null);

// ---- Редактор ----
let curId=null;
function openEditor(id){
  curId=id;
  const it=id?db.items.find(x=>x.id===id):null;
  const ed=document.createElement('div');ed.id='editor';
  ed.innerHTML=
    '<div class="ehead">'+
      '<button class="iconbtn" id="eBack"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>'+
      '<span id="saveState">Сохранено</span>'+
    '</div>'+
    '<input id="eTitle" placeholder="Заголовок" autocomplete="off">'+
    '<textarea id="eText" placeholder="Текст записи…"></textarea>'+
    '<div class="etools"><div class="inner">'+
      '<select id="eCat"><option value="">Без категории</option>'+db.cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'<option value="__new__">+ Новая категория…</option></select>'+
      '<div class="act">'+
        '<button class="iconbtn" id="eDel" title="Удалить"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>'+
      '</div>'+
    '</div></div>';
  document.body.appendChild(ed);
  const t=ed.querySelector('#eTitle'),x=ed.querySelector('#eText'),sel=ed.querySelector('#eCat');
  if(it){t.value=it.title;x.value=it.text;sel.value=it.cat||''}
  sel.onchange=()=>{
    if(sel.value==='__new__'){
      const name=(prompt('Название категории:')||'').trim();
      if(name&&!db.cats.includes(name)){db.cats.push(name);save()}
      sel.innerHTML='<option value="">Без категории</option>'+db.cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')+'<option value="__new__">+ Новая категория…</option>';
      if(name)sel.value=name;else sel.value='';
    }
    touch();
  };
  function touch(){
    let rec=db.items.find(v=>v.id===curId);
    if(!rec){rec={id:Date.now()+''+Math.floor(Math.random()*99),title:'',text:'',cat:'',updated:Date.now()};db.items.push(rec);curId=rec.id}
    rec.title=t.value;rec.text=x.value;rec.cat=sel.value==='__new__'?'':sel.value;rec.updated=Date.now();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{save();const s=ed.querySelector('#saveState');if(s){s.classList.add('show');setTimeout(()=>s.classList.remove('show'),1400)}},500);
  }
  t.addEventListener('input',touch);x.addEventListener('input',touch);
  ed.querySelector('#eBack').onclick=()=>{clearTimeout(saveTimer);save();ed.remove();renderChips();render()};
  ed.querySelector('#eDel').onclick=()=>{
    const idx=db.items.findIndex(v=>v.id===curId);if(idx<0){ed.remove();return}
    const removed=db.items.splice(idx,1)[0];save();clearTimeout(saveTimer);ed.remove();render();
    toast('Запись удалена',()=>{db.items.splice(Math.min(idx,db.items.length),0,removed);save();render()});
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
renderChips();render();