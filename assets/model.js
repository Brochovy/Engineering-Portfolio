// Keep the library and assembly off the critical path of the project page.
const panel=document.querySelector('#model');
const canvas=panel.querySelector('canvas');
const status=panel.querySelector('[role=status]');
const file=panel.querySelector('a[download]');
const buttons=Object.fromEntries([...panel.querySelectorAll('button')].map(b=>[b.dataset.action,b]));
const observer=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  observer.disconnect();
  start().catch(error=>{
    console.error(error);
    status.textContent='3D preview unavailable. Try a browser with WebGL 2 or download the model.';
    file.hidden=false;
    canvas.hidden=true;
  });
},{rootMargin:'450px'});
observer.observe(panel);

function fullscreen(){
  const button=buttons.full;
  function expand(active){
    panel.classList.toggle('expanded',active);
    button.title=active?'Exit fullscreen':'Enter fullscreen';
    button.setAttribute('aria-label',button.title);
    if(!active)panel.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  document.addEventListener('fullscreenchange',()=>expand(document.fullscreenElement===panel));
  button.onclick=async()=>{
    if(document.fullscreenElement===panel)return document.exitFullscreen();
    if(panel.classList.contains('expanded'))return expand(false);
    // Fill the viewport on devices without element fullscreen support.
    try{await panel.requestFullscreen()}catch{expand(true)}
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.fullscreenElement&&panel.classList.contains('expanded'))expand(false);
  });
}

async function start(){
  const T=await import('./three-180.js');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,0.001,100);
  const gltf=await new T.GLTFLoader().loadAsync(file.href,e=>{
    if(e.total)status.textContent='Loading 3D model… '+Math.round(e.loaded*100/e.total)+'%';
  });
  const model=gltf.scene;
  const bounds=new T.Box3().setFromObject(model,true);
  model.position.sub(bounds.getCenter(new T.Vector3()));
  scene.add(model);
  const scale=1/bounds.getSize(new T.Vector3()).length();
  model.position.multiplyScalar(scale);
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld();
  const name=file.pathname.split('/').pop();
  const views={
    'line-drawing-robot.glb':[-1.7,0.65,1],
    'bottle-opener.glb':[0.9,1.6,1.6],
    'wheelchair-storage-system.glb':[1.2,1,1.6],
    'robot-end-effector.glb':[0.8,1.4,1.6]
  };
  const env=new T.RoomEnvironment();
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(env,0.04,0.1,100,{size:64}).texture;
  const dark=name==='wheelchair-storage-system.glb';
  scene.environmentIntensity=dark?0.8:0.29;
  pmrem.dispose();
  env.dispose();
  const key=new T.DirectionalLight(0xfff7ee,dark?3.5:2.2);
  key.position.set(-4,7,3);
  scene.add(key,new T.HemisphereLight(0xf4f9ff,0xb7d6ff,0.55));
  const controls=new T.OrbitControls(camera,canvas);
  controls.minZoom=0.25;
  controls.maxZoom=18;
  controls.listenToKeyEvents(canvas);
  controls.keyRotateSpeed=12;
  const direction=new T.Vector3(...(views[name]||[1,0.65,1.4])).normalize();
  camera.position.copy(direction);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  // Fit the actual projected vertices, including long and asymmetric parts.
  const local=new T.Box3(),v=new T.Vector3();
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const transform=camera.matrixWorldInverse.clone().multiply(mesh.matrixWorld);
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i++)local.expandByPoint(v.fromBufferAttribute(positions,i).applyMatrix4(transform));
  });
  const center=local.getCenter(new T.Vector3()).applyMatrix4(camera.matrixWorld);
  const size=local.getSize(new T.Vector3());
  let fitted=false;
  function render(){renderer.render(scene,camera)}
  function reset(){
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(direction,3);
    camera.zoom=1;
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h))));
    renderer.setSize(w,h,false);
    const aspect=w/h;
    const half=0.62*Math.max(size.x/aspect,size.y);
    camera.left=-half*aspect;
    camera.right=half*aspect;
    camera.top=half;
    camera.bottom=-half;
    camera.updateProjectionMatrix();
    if(!fitted){
      fitted=true;
      reset();
    }else render();
  }
  function zoom(factor){
    camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom/factor));
    camera.updateProjectionMatrix();
    render();
  }
  buttons.in.onclick=()=>zoom(0.8);
  buttons.out.onclick=()=>zoom(1.25);
  buttons.reset.onclick=reset;
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Home')reset();
    else if(e.key==='+'||e.key==='=')zoom(0.8);
    else if(e.key==='-')zoom(1.25);
    else return;
    e.preventDefault();
  });
  controls.addEventListener('change',render);
  resize();
  new ResizeObserver(resize).observe(canvas.parentElement);
  fullscreen();
  status.hidden=true;
  for(const button of Object.values(buttons))button.disabled=false;
}
