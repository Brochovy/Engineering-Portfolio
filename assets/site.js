document.documentElement.classList.add('js');
const toggle=document.querySelector('.toggle');
toggle.hidden=false;
function setMenu(open){
  if(toggle.getAttribute('aria-expanded')===String(open))return;
  toggle.setAttribute('aria-expanded',open);
  toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
}
toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))setMenu(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){
    setMenu(false);
    toggle.focus();
  }
});

function highlight(nav,links){
  const items=Array.from(document.querySelectorAll(nav+' a[href*="#"]')).map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(([,s])=>s);
  if(!items.length)return;
  let active;
  const update=()=>{
    const atEnd=links && window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3;
    let i=items.length-1;
    if(!atEnd)while(i>=0 && items[i][1].getBoundingClientRect().top>=125)i--;
    const current=items[i]?.[0];
    if(current===active)return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current','location');
    active=current;
  };
  update();
  window.addEventListener('scroll',update,{passive:true});
}
highlight('#navigation',true);
highlight('.toc',false);

const dialog=document.querySelector('dialog');
if(dialog){
  const viewport=dialog.querySelector('.viewer');
  const image=viewport.querySelector('img');
  const [less,more,close]=dialog.querySelectorAll('.tools button');
  const [prev,next]=dialog.querySelectorAll('.photoStep');
  let photos=[],index=0;
  let pending;
  function cancelPhoto(){
    if(!pending)return;
    pending.removeAttribute('src');
    pending=null;
  }
  dialog.addEventListener('close',cancelPhoto);
  function showPhoto(offset){
    index=(index+offset+photos.length)%photos.length;
    const link=photos[index];
    const preview=link.querySelector('img');
    image.alt=preview.alt;
    cancelPhoto();
    if(link.pathname.startsWith('/assets/media/full/')){
      // Show the existing preview until the original is ready, even on a slow connection.
      image.src=preview.currentSrc || preview.src;
      const original=pending=new Image();
      original.src=link.href;
      original.decode().then(()=>{
        if(pending===original)image.src=original.src;
      }).catch(()=>{}).finally(()=>{
        if(pending===original)pending=null;
      });
    }else image.src=link.href;
    dialog.querySelector('#caption').textContent=link.nextElementSibling?.textContent||image.alt;
    zoom(1);
    viewport.scrollTo(0,0);
  }
  prev.onclick=()=>showPhoto(-1);
  next.onclick=()=>showPhoto(1);
  dialog.addEventListener('keydown',e=>{
    if(photos.length<2||scale>1||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    showPhoto(e.key==='ArrowLeft'?-1:1);
  });
  let scale=1;
  function zoom(value){
    scale=Math.min(5,Math.max(1,value));
    const centerX=(viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth;
    const centerY=(viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight;
    viewport.classList.toggle('large',scale>1);
    image.style.width=scale*100+'%';
    less.disabled=scale===1;
    more.disabled=scale===5;
    viewport.scrollLeft=centerX*viewport.scrollWidth-viewport.clientWidth/2;
    viewport.scrollTop=centerY*viewport.scrollHeight-viewport.clientHeight/2;
  }
  for(const link of document.querySelectorAll('.zoom')){
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;
      e.preventDefault();
      const group=link.closest('.buildPhotos, .comparison, .designFigures, .photoGallery');
      photos=group?[...group.querySelectorAll('.zoom')]:[link];
      index=photos.indexOf(link);
      prev.hidden=next.hidden=photos.length<2;
      dialog.showModal();
      showPhoto(0);
    });
  }
  less.onclick=()=>zoom(scale-1);
  more.onclick=()=>zoom(scale+1);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
const filters=document.querySelector('.filters');
if(filters){
  filters.hidden=false;
  const status=document.querySelector('[role=status]');
  const apply=()=>{
    const key=new URLSearchParams(location.search).get('skill')||'';
    filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===key));
    let n=0;
    for(const card of document.querySelectorAll('.card')){
      card.hidden=!!key&&!card.dataset.caps.split(' ').includes(key);
      if(!card.hidden)n++;
    }
    status.textContent=n?n+(n===1?' project':' projects'):'No matching projects. Choose All projects to reset.';
  };
  filters.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    history.pushState(null,'',location.pathname+(button.dataset.filter?'?skill='+button.dataset.filter:''));
    apply();
  };
  window.addEventListener('popstate',apply);
  apply();
}
