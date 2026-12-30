import {closeSync, existsSync, openSync, readFileSync, readSync, writeFileSync, mkdirSync, readdirSync, unlinkSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';

const read = f => readFileSync(f,'utf8');
function versioned(file){
  const hash=createHash('sha256').update(read('assets/'+file)).digest('hex').slice(0,12);
  return '/assets/'+file+'?v='+hash;
}
const stylesheet=versioned('site.css');
const siteScript=versioned('site.js');
const modelScript=versioned('model.js');
const watchScript=versioned('watch.js');
const json = f => JSON.parse(read(f));
const icons = json('src/icons.json');
const nonEngineeringUrl='/projects/non-engineering/';
const projects = readdirSync('src/projects').filter(f=>f.endsWith('.json')).map(f=>{
  const slug = f.slice(0,-5);
  if(!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid slug '+slug);
  const p=json('src/projects/'+f);
  if (['archive','non-engineering'].includes(slug)) throw Error('Reserved project slug '+slug);
  const kind=p.kind ?? 'engineering';
  if (!['engineering','non-engineering'].includes(kind)) throw Error('Invalid project kind for '+slug);
  if(p.youtubeId && (kind!=='non-engineering' || !/^[A-Za-z0-9_-]{11}$/.test(p.youtubeId))) {
    throw Error('Invalid YouTube project '+slug);
  }
  if(p.photos?.length){
    if(kind!=='non-engineering' || p.youtubeId || p.photos.some(([n,alt])=>!/^\d+$/.test(n) || !alt))
      throw Error('Invalid photo gallery '+slug);
    p.photos.sort(([a],[b])=>Number(a)-Number(b));
    const [first,alt]=p.photos[0];
    if(first!=='01')throw Error('Missing cover photo 01 for '+slug);
    p.cover=[slug+'/'+first,alt];
  }
  const base=kind==='non-engineering' ? nonEngineeringUrl : '/projects/';
  return {...p,kind,slug,url:base+slug+'/'};
}).filter(p=>p.photos?.length!==0).sort((a,b)=>a.order-b.order);
const studies=projects.filter(p=>!p.youtubeId && !p.photos);
const engineering=projects.filter(p=>p.kind==='engineering');
const selected=engineering.slice(0,4);
const featured=selected[0];
if(!featured) throw Error('At least one engineering project is required');
const gallery='/#projects';
const collections=[
  {url:'/projects/archive/', title:'Archived Engineering Projects', items:engineering.slice(4),
    description:'Engineering projects from outside my current homepage selection.', empty:'No engineering projects have been archived yet.'},
  {url:nonEngineeringUrl, title:'Non-Engineering Projects', items:projects.filter(p=>p.kind==='non-engineering'),
    description:'Explore my projects outside engineering.', empty:'No non-engineering projects have been added yet.'}
];
const domain='https://'+read('CNAME').trim();
const email='arnoldhenning.career@gmail.com';
const profile='https://www.linkedin.com/in/philip-arnold-henning/';
const capabilities=[
  ['design','box','Mechanical design and CAD','design'],
  ['analysis','settings','Engineering analysis','design'],
  ['build','wrench','Manufacturing and prototyping','system'],
  ['testing','chart-no-axes-column','Experimental engineering','testing']
];
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icon = id=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
const linkedin=`<a class="util" href="${profile}" target="_blank" rel="noopener noreferrer"><span class="in" aria-hidden="true">in</span>LinkedIn ${icon('arrow-up-right')}</a>`;
const resume=`<a class="util" href="/Arnold_Henning_Resume.pdf" download>${icon('download')}Résumé PDF</a>`;
const brand=`<a class="brand" href="/"><img width="41" height="28" src="/assets/mark.svg" alt="">Arnold Henning</a>`;
const links=`<div class="links">${linkedin}${resume}</div>`;
// Keep preview dimensions and crops independent of the original used for zoom.
function fullSize(id){
  for(const ext of ['jpg','png']){
    const url='/assets/media/full/'+id+'.'+ext;
    if(existsSync('.'+url))return url;
  }
  return '/assets/media/'+id+'.jpg';
}
const photo=(asset,priority=false)=>{
  let [id,alt]=asset, base='/assets/media/'+id;
  const hasSmall=existsSync('.'+base+'-sm.webp');
  if(!existsSync('.'+base+'.webp')||!existsSync('.'+base+'.jpg')||!alt) throw Error('Missing figure '+id);
  const {width,height}=jpegSize(id);
  return `<picture><source type="image/webp" srcset="${hasSmall?base+'-sm.webp 640w, '+base+'.webp '+width+'w':base+'.webp'}" sizes="(max-width: 760px) 100vw, 600px"><img width="${width}" height="${height}" src="${base}.jpg" alt="${esc(alt)}" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async"></picture>`;
};
// Read just the JPEG marker headers, skipping metadata and image data.
const dimensions=new Map();
function jpegSize(id) {
  if(dimensions.has(id))return dimensions.get(id);
  const fd=openSync('assets/media/'+id+'.jpg','r');
  const header=Buffer.alloc(9);
  try {
    let offset=2;
    while(readSync(fd,header,0,header.length,offset)===header.length && header[0]===0xff){
      if([0xc0,0xc1,0xc2].includes(header[1])){
        const size={width:header.readUInt16BE(7),height:header.readUInt16BE(5)};
        dimensions.set(id,size);
        return size;
      }
      offset+=2+header.readUInt16BE(2);
    }
  } finally {
    closeSync(fd);
  }
  throw Error('Missing JPEG size for '+id);
}
const pages=new Map();
function page(path,title,desc,body,project=null) {
  const notFound=path==='/404.html', detail=!!project;
  const og=(project||featured).cover[0];
  if(!existsSync('assets/media/'+og+'-share.jpg')) throw Error('Missing share image for '+og);
  pages.set(path,`<!doctype html>
<html lang="en-CA"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${notFound?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+domain+path+'">'}
<meta name="theme-color" content="#101b26">
<meta property="og:title" content="${esc(title)}"><meta property="og:type" content="${detail?'article':'website'}">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${domain+path}">
<meta property="og:image" content="${domain}/assets/media/${og}-share.jpg">
<meta property="og:image:alt" content="${esc((project||featured).cover[1])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter.woff2" crossorigin>
${path==='/'&&featured.hero?.[0]==='robot-cad'?'<link rel="preload" as="image" href="/assets/media/robot-cad.webp" fetchpriority="high">':''}
<link rel="stylesheet" href="${stylesheet}"><script src="${siteScript}" defer></script>
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">${brand}
<a class="mobile contact" href="/#contact">Contact</a>
<button class="mobile toggle" hidden aria-controls="navigation" aria-expanded="false" aria-label="Open menu">${icon('menu')}${icon('x')}</button>
<nav aria-label="Primary" id="navigation"><a href="${gallery}" ${path.startsWith('/projects/')?'aria-current="true"':''}>Projects</a><a href="/#about">About</a><a href="/#contact">Contact</a>${resume}</nav></div></header>
<main id="main">${body}</main>
<footer><div class="wrap"><div><b>Arnold Henning</b><span>Mechanical Engineering Student</span></div>
${path==='/'?'':`<a href="mailto:${email}">${email}</a>${linkedin}`}<small>© ${new Date().getFullYear()} Arnold Henning</small></div></footer>
${detail && !project.youtubeId?`<dialog aria-label="${project.photos?'Enlarged photograph':'Enlarged engineering figure'}"><div class="tools"><button aria-label="Zoom out">${icon('zoom-out')}</button><button aria-label="Zoom in">${icon('zoom-in')}</button><button aria-label="Close image" autofocus>${icon('x')}</button></div><div class="viewer" tabindex="0" role="region" aria-label="Use arrow keys to pan enlarged image"><img alt=""></div><button hidden class="photoStep prev" aria-label="Previous photo">${icon('arrow-left')}</button><button hidden class="photoStep next" aria-label="Next photo">${icon('arrow-right')}</button><p id="caption" aria-live="polite"></p></dialog>`:''}
</body></html>`);
}
const tagList=items=>`<div class="tags">${items.map(t=>'<span>'+esc(t)+'</span>').join('')}</div>`;
function filmCover(p,poster=false){
  const local='/assets/media/'+p.cover[0]+'.jpg';
  if(!p.youtubeThumbnail)return poster?`<img fetchpriority="high" alt="" src="${fullSize(p.cover[0])}">`:photo(p.cover);
  if(!existsSync('.'+local))throw Error('Missing fallback poster for '+p.slug);
  return `<img ${poster?'fetchpriority="high"':'loading="lazy"'} alt="${poster?'':esc(p.cover[1])}" src="https://i.ytimg.com/vi/${p.youtubeId}/maxresdefault.jpg" referrerpolicy="no-referrer" data-fallback="${esc(local)}" onload="if(this.naturalWidth<=120)this.onerror()" onerror="this.onload=this.onerror=null;this.src=this.dataset.fallback">`;
}
function card(p,strong=false){
  if(p.youtubeId || p.photos){
    return `<a class="card" href="${p.url}">
    <div class="thumb${p.photos?' '+p.slug:''}">${p.photos?photo(p.cover):filmCover(p)}</div>
    <div class="copy"><span class="label">${esc(p.category)}</span><h3>${esc(p.title)}</h3>
    <p>${esc(p.objective)}</p>
    ${tagList(p.skills)}
    <span class="action">View Project ${icon('arrow-up-right')}</span></div></a>`;
  }
  const thumbnail = p.hero || p.cover;
  return `<a href="${p.url}" class="card ${strong?'feature':''}" data-caps="${Object.keys(p.evidence).join(' ')}">
  <div class="thumb ${thumbnail[0]}">${photo(thumbnail)}</div>
  <div class="copy"><span class="label">${esc(p.category)}</span><h3>${esc(p.title)}</h3>
  <p>${esc(p.objective)}</p><p class="role"><b>My role</b> · ${esc(p.role)}</p>
  ${tagList((p.cardTagsFirst || []).concat(p.tags))}
  <span class="action">View Project ${icon('arrow-up-right')}</span></div></a>`;
}
function heading(n,label,title){
  return `<div class="eyebrow">${n} / ${label}</div><h2>${title}</h2>`;
}
const snapshot=[
  ['graduation-cap','Education','McMaster University'],
  ['calendar-days','Academic status','Year 2 · Class of 2029'],
  ['crosshair','Engineering focus','Propulsion & Mechanisms'],
  ['award','Level 1 GPA','11.8 / 12']
];
function skills(){
  return capabilities.map(([key,glyph,label,anchor])=>{
    const matched=engineering.filter(p=>p.evidence[key]).slice(0,2);
    if(!matched.length) return '';
    const entries=matched.map(p=>p.evidence[key]);
    if(key==='design') entries.unshift('SolidWorks CAD');
    return `<article>${icon(glyph)}<h3>${label}</h3><p>${entries.map(esc).join('<br>')}</p>
    <b>Demonstrated in</b>${matched.map(p=>`<a href="${p.url}#${anchor}">${esc(p.title)} ${icon('arrow-up-right')}</a>`).join('')}</article>`;
  }).join('');
}
const diagram=featured.hero?.[0]==='robot-cad'?read('src/robot.html'):photo(featured.hero||featured.cover,true);
page('/','Arnold Henning | Mechanical Engineering Portfolio','Mechanical engineering student at McMaster University. Explore my CAD drawings, built prototypes, engineering decisions and test results.',`
<section class="hero dark"><div class="wrap split">
<div class="intro">
<div class="eyebrow">Mechanical Engineering <span>/</span> McMaster University</div>
<h1>Arnold Henning<span>.</span></h1>
<p class="position">Mechanical design, from CAD to testing.</p>
<p class="statement">I'm a second-year mechanical engineering student interested in aerodynamics, propulsion and mechanical systems across aerospace, defence and motorsport.</p>
<div class="buttons"><a class="btn" href="#projects">Explore Projects ${icon('arrow-down')}</a><a class="btn secondary" href="#contact">Get in Touch ${icon('arrow-up-right')}</a></div>
${links}</div>
<a class="visual" href="${featured.url}">${diagram}<span class="caption">${esc(featured.title)} ${icon('arrow-up-right')}</span></a>
</div></section>
<section class="snapshot" aria-label="Engineering snapshot"><div class="wrap">${snapshot.map(([glyph,key,v])=>`<div>${icon(glyph)}<div><span class="label">${key}</span><strong>${v}</strong></div></div>`).join('')}</div></section>
<section class="wrap showcase" id="projects">${heading('01','Projects','Selected engineering projects')}
${card(featured,true)}
<div class="cards">${selected.slice(1).map(p=>card(p)).join('')}</div>
<nav class="collection-links" aria-label="More projects">${collections.map(({url,title})=>`<a href="${url}">${esc(title)}</a>`).join('')}</nav></section>
<section class="skills"><div class="wrap">${heading('02','Skills','Technical capabilities')}<div class="groups">${skills()}</div></div></section>
<div class="wrap background" id="about">
<section>${heading('03','About','The mind behind it all')}
<p>I enjoy taking ideas beyond the drawing board through hands-on engineering: developing concepts in CAD, simulating performance, bringing designs to life through fabrication, and identifying opportunities for improvement through testing and iterations.</p>
<p>I am particularly interested in aerospace, defence and motorsport applications, where performance and practical engineering come together. I’m fascinated by how mechanical systems behave; especially how mechanical loads and fluid dynamics influence the design of propulsion systems and vehicles.</p>
<p>Through personal and academic projects, I'm continually developing my engineering skills and seeking to apply theoretical knowledge to practical challenges. Outside the lab, I enjoy airshow photography and playing sports.</p></section>
<section>${heading('04','Background','Experience and credentials')}
<ol class="timeline"><li><span>2025 – 2029 · Expected</span><h3>Mechanical Engineering Co-op, BEng</h3>McMaster University · Hamilton, ON</li>
<li><span>September 2026</span><h3>Introduction to Ansys Fluent</h3>Ansys Innovation Course · CFD workflow and interface</li>
<li><span>March 2025</span><h3>Assistant Baseball Coach, The Baseball Zone</h3>Taught pitching fundamentals to groups of 10 or more children aged 5 to 12 at a camp in Mississauga, ON</li>
<li><span>2019 – 2024</span><h3>Co-founder, ByeBroers</h3>Financial oversight and customer service for a small family business in South Africa</li></ol></section>
</div>
<section id="contact" class="dark"><div class="wrap"><div>${heading('05','Contact','Let’s connect.')}
<p>I’m based in Oakville, Ontario, and I'm available for a four-month engineering internship/co-op starting in May 2027.</p></div>
<div><a class="btn" href="mailto:${email}">${icon('mail')}${email}</a>${links}</div></div></section>`);

const crumbs=title=>`<nav class="wrap crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / ${title?'<a href="'+gallery+'">Projects</a> / ':''}<span>${esc(title||'Projects')}</span></nav>`;
const figure=([id,alt,caption],primary=false,enlargedCaption)=>{
  const svg=existsSync('assets/media/'+id+'.svg');
  const url=svg?'/assets/media/'+id+'.svg':fullSize(id);
  return `<figure class="fig-${id}"><a class="zoom" href="${url}" aria-label="Enlarge — ${esc(alt)}">${svg?`<img src="${url}" alt="${esc(alt)}" loading="lazy">`:photo([id,alt],primary)}<span>${icon('expand')}</span></a>${enlargedCaption?'<figcaption hidden>'+esc(enlargedCaption)+'</figcaption>':caption?'<figcaption>'+esc(caption)+'</figcaption>':''}</figure>`;
};
const list=items=>'<ul>'+items.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
function chart(values){
  const point=(v,i)=>`<circle cx="${68+i*49}" cy="${35+(12.1-v)*170}" r="5" fill="#155e85"/><text x="${68+i*49}" y="246" text-anchor="middle">${i+1}</text>`;
  return `<figure class="plot"><svg role="img" aria-label="Peak force per trial in newtons, from 11.21 to 12.00" viewBox="0 0 550 288"><text x="10" y="17">Peak force (N)</text>
  ${[11,11.25,11.5,11.75,12].map(v=>`<g transform="translate(0 ${35+(12.1-v)*170})"><path d="M52 0H530" stroke="#c3d0d8"/><text x="43" y="5" text-anchor="end">${v}</text></g>`).join('')}
  ${values.map(point).join('')}<text x="289" text-anchor="middle" y="275">Trial number</text></svg>
  <figcaption>Peak force when the meter signaled 2 Nm. Trial 9 had the highest reading.</figcaption><details><summary>View readings in newtons</summary>${values.map(v=>v.toFixed(2)).join(' · ')}</details></figure>`;
}
function modelViewer(p, file){
  const button=(key,label,glyph)=>`<button type="button" data-action="${key}" aria-label="${label}" title="${label}" disabled>${icon(glyph)}</button>`;
  return `<div id="model" class="cad" role="region" aria-label="${esc(p.title)} 3D viewer" tabindex="-1">
    <div class="cadBar"><strong>${icon('box')} 3D model</strong><div>
      ${button('out','Zoom out','zoom-out')}${button('in','Zoom in','zoom-in')}
      ${button('reset','Reset view','crosshair')}${button('full','Enter fullscreen','expand')}
    </div></div>
    <div class="stage"><canvas tabindex="0" aria-label="${esc(p.title)}. Arrow keys pan, Shift and arrows rotate, plus and minus zoom, Home resets."></canvas>
      <div role="status">Loading 3D model…</div></div>
    <div class="cadHint"><span>Drag to rotate · Ctrl + scroll to zoom · Right-drag to pan</span><span>Drag to rotate · Pinch to zoom · Two fingers to pan</span></div>
    <a hidden href="${file}" download>Download 3D model (.glb)</a>
    <script type="module" src="${modelScript}"></script>
  </div>`;
}
function videoFigure([id,caption],playerId){
  return `<figure><video id="${playerId}" controls playsinline muted loading="lazy" preload="none" poster="/assets/media/${id}.jpg" src="/assets/media/${id}.mp4" aria-describedby="${playerId}-description"></video>
    <figcaption id="${playerId}-description">${esc(caption)}</figcaption></figure>`;
}
function testRun(p){
  return `<div class="testRun paired">
    ${videoFigure(p.testVideo,'test-run')}
    ${figure(p.testFigure)}
  </div><p>${esc(p.testing)}</p><script src="${watchScript}" defer></script>`;
}
const paragraph=s=>'<p>'+esc(s)+'</p>';
function designDecision([title,body,asset,layout]){
  const gallery=Array.isArray(asset?.[0]);
  const media=gallery
    ? `<div class="designFigures paired">${asset.map(item=>figure(item)).join('')}</div>`
    : asset?figure(asset):'';
  const paired=!gallery && (asset || layout==='compact');
  return `<div class="decision ${paired?'paired':''}"><div><h3>${esc(title)}</h3>${paragraph(body)}</div>${media}</div>`;
}
function iterations(items){
  return '<ol>'+items.map(([title,body,images])=>{
    const copy=`<h3>${esc(title)}</h3><p>${esc(body)}</p>`;
    if(images?.length===1)return `<li class="paired"><div>${copy}</div>${figure(images[0])}</li>`;
    const comparison=images?`<div class="comparison">${images.map((asset,i)=>`<div><b class="label">${i?'After':'Before'}</b>${figure(asset)}</div>`).join('')}</div>`:'';
    return `<li>${copy}${comparison}</li>`;
  }).join('')+'</ol>';
}
function contributionMedia(p){
  if(p.contributionFigure)return figure(p.contributionFigure);
  if(!p.contributionPhotos)return p.hero?figure(p.cover):'';
  const photos=p.contributionPhotos.map((key,i)=>{
    const [id,alt]=p[key];
    return figure([id,alt],false,p.enlargedCaptions?.[i]);
  });
  const caption=p.contributionCaption || p.cover[2];
  return `<div class="buildPhotos"><div>${photos.join('')}</div>${caption?'<p>'+esc(caption)+'</p>':''}</div>`;
}
function projectSkills(p,heading='Technical Skills &amp; Tools'){
  return `<div class="projectSkills"><h3>${heading}</h3>
    ${tagList(p.skills || p.tags)}</div>`;
}
function study(p){
  const model='/assets/models/'+p.slug+'.glb';
  const hasModel=existsSync('.'+model);
  const viewer=hasModel?modelViewer(p,model):'';
  const demo=p.systemVideo?videoFigure(p.systemVideo,'system-demo'):'';
  const drawing=p.systemFigure?figure(p.systemFigure):'';
  const photos=p.systemPhotos ? `<div class="comparison configurations">${p.systemPhotos.map(asset=>figure(asset)).join('')}</div>` : '';
  const systemMedia=demo && drawing ? demo+drawing+viewer : photos+viewer+demo+drawing;
  const navigation={overview:'Overview',contribution:'My contribution',design:'Design',iterations:'Iterations',testing:'Testing',results:'Results',reflection:'Reflection'};
  const lessons=p.lessons?.trim();
  if(lessons) navigation.lessons='What I learned';
  let count=0;
  function section(id,title,content,media='',className=''){
    return `<section id="${id}" class="part ${media?'paired':''} ${className}"><div><h2><span>${String(++count).padStart(2,'0')}</span>${title}</h2>${content}</div>${media}</section>`;
  }
  const relevance=q=>q.tags.filter(t=>p.tags.includes(t)).length*2+Object.keys(q.evidence).filter(k=>p.evidence[k]).length;
  const related=studies.filter(q=>q!==p && q.kind===p.kind).sort((a,b)=>relevance(b)-relevance(a)).slice(0,2);
  const info=[['users',p.team],['calendar-days',p.dates],['user-round',p.heroRole || p.role]];
  page(p.url,p.title+' | Arnold Henning',p.lead,`
  <div class="dark projectHero">
  ${crumbs(p.title)}
  <div class="wrap split"><div>
  <div class="eyebrow">${esc(p.category)}</div><h1>${esc(p.title)}</h1><p>${esc(p.lead)}</p>
  <div class="meta">${info.map(([glyph,s])=>`<span>${icon(glyph)}${esc(s)}</span>`).join('')}</div>
  <div class="course">${esc(p.course)} <span>${esc(p.status)}</span>${p.testVideo?'<div class="runLinks">':''}${hasModel?`<a class="cadLink" href="#model">${icon('box')} View 3D model ${icon('arrow-down')}</a>`:''}${p.testVideo?`<a href="#test-run" class="cadLink watch"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5-3.5Z" fill="currentColor"/></svg>Watch it draw</a></div>`:''}</div></div>
  ${figure([...(p.hero||p.cover).slice(0,2)],true,p.heroCaption)}</div></div>
  <nav class="toc" aria-label="In this project"><div class="wrap">${Object.entries(navigation).map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')}</div></nav>
  <div class="wrap study">
  ${section('overview','Overview',paragraph(p.overview),`<div><dl class="metrics">${p.metrics.map(([number,label])=>`<div><dt>${esc(label)}</dt><dd>${esc(number)}</dd></div>`).join('')}</dl>
    ${projectSkills(p)}</div>`)}
  ${section('contribution','My contribution',list(p.contribution),contributionMedia(p))}
  ${section('problem','The challenge',paragraph(p.problem),p.problemFigure?figure(p.problemFigure):'')}
  ${section('system','How it works',paragraph(p.system),systemMedia)}
  ${section('design','Engineering approach',p.design.map(designDecision).join(''))}
  ${section('iterations','Design iterations',iterations(p.iterations))}
  ${section('testing','Testing and limitations',p.testVideo?testRun(p):paragraph(p.testing),p.testVideo?'':p.readings?chart(p.readings):p.testFigure?figure(p.testFigure):'')}
  ${section('results','Results and conclusions',`<table><thead><tr><th scope="col">Measure</th><th scope="col">Result</th><th scope="col">Assessment</th></tr></thead><tbody>${p.results.map(row=>`<tr><th scope="row">${esc(row[0])}</th><td>${esc(row[1])}</td><td>${esc(row[2])}</td></tr>`).join('')}</tbody></table>`)}
  ${section('reflection','What I would do next',paragraph(p.reflection))}${lessons?section('lessons',navigation.lessons,paragraph(lessons)):''}
  </div><section class="more"><div class="wrap">${related.length?'<h2>Related projects</h2>':''}
  <div>${related.map(q=>`<a href="${q.url}">${photo(q.cover)}${esc(q.title)} ${icon('arrow-up-right')}</a>`).join('')}</div>
  <a class="action" href="${gallery}">${icon('arrow-left')} Back to projects</a></div></section>`,p);
}
const creativeCrumbs=`<nav class="wrap crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${gallery}">Projects</a> / <a href="${nonEngineeringUrl}">Non-Engineering Projects</a></nav>`;
function filmPage(p){
  const title=esc(p.title);
  const embed='https://www.youtube-nocookie.com/embed/'+p.youtubeId;
  // The poster keeps the player local until the visitor chooses to watch.
  const poster=`<!doctype html><html lang="en"><head><title>${title}</title>
    <style>
      body{margin:0;background:#000}
      a,img{display:block;width:100%;height:100vh}
      img{object-fit:contain}
      a:focus-visible{outline:3px solid #87d6ff;outline-offset:-4px}
      svg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:clamp(54px,8vw,90px);color:#101b26;opacity:.65}
      a:hover svg,a:focus-visible svg{color:#155e85;opacity:.85}
    </style></head><body>
    <a href="${embed}?autoplay=1" aria-label="Play ${title}">
      ${filmCover(p,true)}
      <svg aria-hidden="true" viewBox="0 0 80 54"><rect x="1" y="1" width="78" height="52" rx="12" fill="currentColor" stroke="white"/><path fill="white" d="M33 15v24l20-12z"/></svg>
    </a></body></html>`;
  const credits=Array.isArray(p.credits) ? list(p.credits) : Object.entries(p.credits ?? {}).map(([heading,entries])=>
    `<div><h3>${esc(heading)}</h3>${list(entries)}</div>`).join('');
  page(p.url,p.title+' | Arnold Henning',p.objective,`
  <div class="dark projectHero">
    ${creativeCrumbs}
    <div class="wrap cinema">
      <div class="filmTitle"><h1>${title}</h1>
        <a class="btn" href="https://www.youtube.com/watch?v=${p.youtubeId}" target="_blank" rel="noopener noreferrer">Open in YouTube ${icon('arrow-up-right')}</a>
      </div>
      <iframe title="${title}" src="${embed}" srcdoc="${esc(poster)}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
    </div>
  </div>
  <div class="wrap study">
    <section class="part paired filmAbout">
      <div><h2>Description</h2>${p.description.map(paragraph).join('')}</div>
      ${projectSkills(p,'Skills &amp; Tools')}
    </section>
${credits?`    <section class="part"><h2>Credits</h2><div class="filmCredits">${credits}</div></section>`:''}
    <div class="part"><a class="action" href="${nonEngineeringUrl}">${icon('arrow-left')} Back to Non-Engineering Projects</a></div>
  </div>`,p);
}
function galleryPage(p){
  const instagram=p.instagram ? `<a href="https://www.instagram.com/${encodeURIComponent(p.instagram)}/" target="_blank" rel="noopener noreferrer" aria-label="@${esc(p.instagram)} on Instagram">${icon('instagram')} @${esc(p.instagram)} ${icon('arrow-up-right')}</a>` : '';
  const photos=p.photos.map(([number,alt,title=alt],i)=>{
    const id=p.slug+'/'+number;
    const {width,height}=jpegSize(id);
    const caption=number+' / '+title;
    return `<figure style="--ratio:${width/height}">
      <a class="zoom" href="${fullSize(id)}" aria-label="Enlarge photo ${esc(caption)}" style="aspect-ratio:${width}/${height}">
        ${photo([id,alt],i<2)}<span>${icon('expand')}</span>
      </a><figcaption hidden>${esc(caption)}</figcaption>
    </figure>`;
  });
  const rows=[];
  for(let i=0;i<photos.length;){
    const count=photos.length-i===3 ? 3 : 2;
    rows.push(`<div class="photoRow">${photos.slice(i,i+count).join('')}</div>`);
    i+=count;
  }
  page(p.url,p.title+' | Arnold Henning',p.objective,`
  <div class="dark projectHero">
    ${creativeCrumbs}
    <div class="wrap galleryHeading">
      <div><h1>${esc(p.title)}</h1><p>${esc(p.objective)}${instagram}</p></div>
      ${tagList(p.skills)}
    </div>
  </div>
  <div class="wrap study">
    <section class="photoGallery" aria-label="Photographs">${rows.join('')}</section>
    <div class="part"><a class="action" href="${nonEngineeringUrl}">${icon('arrow-left')} Back to Non-Engineering Projects</a></div>
  </div>`,p);
}
studies.forEach(study);
projects.filter(p=>p.photos).forEach(galleryPage);
projects.filter(p=>p.youtubeId).forEach(filmPage);
for(const {url,title,items,description,empty} of collections){
  const filters=items.length>3 && items[0].kind==='engineering' ? `
  <div class="filters" hidden><button aria-pressed="true" data-filter="">All projects</button>${capabilities.map(([key,,name])=>`<button data-filter="${key}" aria-pressed="false">${name}</button>`).join('')}</div>
  <p role="status"></p>` : '';
  const content=items.length
    ? `${filters}<div class="cards">${items.map(p=>card(p)).join('')}</div>`
    : `<p>${esc(empty)}</p>`;
  page(url,title+' | Arnold Henning',description,`
  ${crumbs(title)}<section class="wrap directory"><h1>${esc(title)}</h1>
  ${content}
  <a class="action" href="${gallery}">${icon('arrow-left')} Back to projects</a></section>`);
}
page('/404.html','Page not found | Arnold Henning','Return to the engineering portfolio.',`
<section class="wrap missing"><div class="eyebrow">404</div><h1>Page not found</h1><p>The page may have moved. You can find my current work below.</p>
<div class="buttons"><a href="/" class="btn">Home</a><a class="action" href="${gallery}">Projects ${icon('arrow-right')}</a></div></section>`);

// Compare in memory so CI never needs a second copy of the site or media.
const checkOnly=process.argv.includes('--check');
function emit(file,content){
  if(existsSync(file) && read(file)===content)return;
  if(checkOnly)throw Error('Stale or missing '+file+'. Run npm run build.');
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,content);
}
const manifest='src/generated.json';
const output=[...pages.keys()].map(url=>url.endsWith('/')?url.slice(1)+'index.html':url.slice(1));
// Only prune retired project pages during an actual build.
for(const filename of !checkOnly && existsSync(manifest)?json(manifest):[]){
  if(/^projects\/(?:non-engineering\/)?(?:[a-z0-9-]+\/)?index\.html$/.test(filename)&&!output.includes(filename)&&existsSync(filename)) unlinkSync(filename);
}
[...pages.values()].forEach((html,i)=>emit(output[i],html+'\n'));
emit(manifest,JSON.stringify(output,null,2)+'\n');
emit('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages.keys()].filter(u=>u.endsWith('/')).map(u=>'<url><loc>'+domain+u+'</loc></url>').join('\n')}
</urlset>\n`);
emit('robots.txt','User-agent: *\nAllow: /\nSitemap: '+domain+'/sitemap.xml\n');
if(!checkOnly)console.log('Built '+studies.length+' case studies for '+domain);
