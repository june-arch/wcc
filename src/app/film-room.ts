import * as THREE from "three";

type GalleryFilm = { title: string; cover: string | null };
export type CorridorEnd = "start" | "end" | null;

export function createFilmRoom(
  canvas: HTMLCanvasElement, films: GalleryFilm[],
  onFocus: (index: number | null) => void, onOpen: (index: number) => void,
  onBoundary: (end: CorridorEnd) => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#fcefe2");
  scene.fog = new THREE.Fog("#fcefe2", 10, 46);
  const camera = new THREE.PerspectiveCamera(56, 1, .05, 100);
  const materials: THREE.MeshBasicMaterial[] = [];
  const textures: THREE.Texture[] = [];
  const geometries = new Set<THREE.BufferGeometry>();
  function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    paint(c.getContext("2d")!);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    return map;
  }
  function material(parameters: THREE.MeshBasicMaterialParameters) {
    const result = new THREE.MeshBasicMaterial(parameters);
    materials.push(result);
    return result;
  }
  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, mat);
    parent.add(object);
    return object;
  }
  const walls = [18, 12.2].map((radius, i) => {
    const map = texture(4, 256, ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#f4e2cf"); g.addColorStop(.25, i ? "#fff6ec" : "#fbeedf");
      g.addColorStop(.86, "#f8e7d6"); g.addColorStop(1, "#e9c9ae");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256);
    });
    const wall = mesh(scene, new THREE.CylinderGeometry(radius, radius, 6.2, 160, 1, true),
      material({ map, side: i ? THREE.FrontSide : THREE.BackSide }));
    wall.position.y = 3.1;
    return wall;
  });
  const floorMap = texture(1024, 1024, ctx => {
    const g = ctx.createRadialGradient(512,512,347,512,512,512);
    g.addColorStop(0,"#cf4630"); g.addColorStop(.55,"#dc5139"); g.addColorStop(1,"#d24a33");
    ctx.fillStyle=g; ctx.fillRect(0,0,1024,1024);
  });
  const disc = new THREE.CircleGeometry(18,160);
  mesh(scene, disc, material({map:floorMap})).rotation.x = -Math.PI/2;
  const canopy = texture(1024,1024,ctx => {
    ctx.fillStyle="#fcefe2"; ctx.fillRect(0,0,1024,1024);
    ctx.fillStyle="#f1bba8";
    for (let i=0;i<48;i+=2) {
      ctx.beginPath(); ctx.moveTo(512,512);
      ctx.arc(512,512,730,i*Math.PI/24,(i+1)*Math.PI/24); ctx.fill();
    }
  });
  const ceiling = mesh(scene, disc, material({map:canopy,side:THREE.BackSide}));
  ceiling.rotation.x = -Math.PI/2; ceiling.position.y=6.2;
  let disposed = false, frame = 0;
  function redraw() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }
  const covers = films.map(film => {
    if (!film.cover) return material({ color: "#f3dfc8" });
    const map = new THREE.TextureLoader().load(film.cover,redraw);
    map.colorSpace=THREE.SRGBColorSpace;
    map.repeat.y=.75; map.offset.y=.125;
    map.anisotropy=renderer.capabilities.getMaxAnisotropy();
    textures.push(map);
    return material({map});
  });
  const labels = films.map(film => material({transparent:true,map:texture(640,250,ctx => {
    ctx.fillStyle="#2e120d"; ctx.font="45px Georgia"; ctx.fillText("OranyeCapture",4,58);
    ctx.font="italic 42px Georgia"; ctx.fillText(film.title,4,120,630);
    ctx.font="25px monospace"; ctx.fillText("WCC  /  WEDDING FILM",4,182);
  })}));
  const gold=material({color:"#c99a3e"});
  const border=new THREE.BoxGeometry(1.43,1.90,.06);
  const face=new THREE.PlaneGeometry(1.36,1.83);
  const labelPlane=new THREE.PlaneGeometry(1.13,.44);
  const halo=material({transparent:true,depthWrite:false,map:texture(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,12,64,64,64);
    g.addColorStop(0,"rgba(255,226,173,.82)");g.addColorStop(1,"rgba(255,226,173,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  })});
  const haloPlane=new THREE.PlaneGeometry(2.9,3.2);
  type Exhibit = { index:number; angle:number; inner:boolean };
  const targets = new Map<THREE.Object3D,Exhibit>();
  const stepAngle = Math.PI / 18;
  for (let index = 0; index < films.length; index++) {
    const inner = index % 2 === 1;
    const radius = inner ? 12.23 : 17.97;
    const angle = -index * stepAngle;
    const group=new THREE.Group();
    scene.add(group);
    group.position.set(radius*Math.cos(angle),1.95,radius*Math.sin(angle));
    group.rotation.y=(inner?1:-1)*Math.PI/2-angle;
    mesh(group,haloPlane,halo).position.z=.003;
    mesh(group,border,gold).position.z=.045;
    const poster=mesh(group,face,covers[index]);
    poster.position.z=.08;
    mesh(group,labelPlane,labels[index]).position.set(-.115,-1.24,.085);
    targets.set(poster,{index,angle,inner});
  }
  const startAngle = .28;
  const lastExhibitAngle = -(films.length - 1) * stepAngle;
  const endAngle = lastExhibitAngle - .08;
  const cap = new THREE.PlaneGeometry(5.9, 6.2);
  const capMaterial = material({ color: "#efdac5", side: THREE.DoubleSide });
  const endWalls = [startAngle + .18, endAngle - .19].map(angle => {
    const wall = mesh(scene, cap, capMaterial);
    wall.position.set(15.1 * Math.cos(angle), 3.1, 15.1 * Math.sin(angle));
    wall.rotation.y = -angle;
    return wall;
  });
  const ray=new THREE.Raycaster(), point=new THREE.Vector2();
  const pickable=[...walls,...endWalls,...targets.keys()];
  const portrait=()=>canvas.clientWidth<canvas.clientHeight;
  const walk=(angle:number)=>({angle,r:portrait()?15.4:15.6,y:portrait()?1.90:1.92,yaw:portrait()?-.42:-.30,pitch:-.12});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let target=startAngle, pose=walk(target), selected:Exhibit|null=null;
  let boundary: CorridorEnd = "start";
  onBoundary(boundary);
  let glide:{from:typeof pose;to:typeof pose;start:number;duration:number}|null=null;
  let previous=performance.now();
  function travel(to:typeof pose,duration=950){
    glide={from:{...pose},to,start:performance.now(),duration:motion.matches?0:duration};redraw();
  }
  if(!motion.matches){pose.r-=.35;travel(walk(target),1400);}
  function focus(exhibit:Exhibit){
    const angle=exhibit.angle;
    selected=exhibit;onFocus(exhibit.index);
    travel({angle,r:exhibit.inner?12.2+(portrait()?5.2:4.26):18-(portrait()?5.2:4.26),
      y:1.95-(portrait()?1.05:.52),yaw:(exhibit.inner?-1:1)*Math.PI/2,pitch:0});
  }
  function back(){
    if(!selected)return false;
    selected=null;onFocus(null);travel(walk(target));return true;
  }
  function moveTo(angle: number) {
    const next = THREE.MathUtils.clamp(angle, endAngle, startAngle);
    if (next === target && !glide) return;
    glide = null;
    pose = walk(pose.angle);
    target = next;
    const end = next === startAngle ? "start" : next === endAngle ? "end" : null;
    if (end !== boundary) {
      boundary = end;
      onBoundary(end);
    }
    redraw();
  }
  function step(delta:number){
    if(back())return;
    moveTo(target - delta * stepAngle);
  }
  function render(now:number){
    frame=0; const dt=Math.min(.08,(now-previous)/1000);previous=now;
    if(glide){
      const t=glide.duration?Math.min(1,(now-glide.start)/glide.duration):1;
      for(const key of ["angle","r","y","yaw","pitch"] as const){
        const ease=1-Math.pow(1-t,key==="yaw"?2:key==="angle"?4:3);
        pose[key]=glide.from[key]+(glide.to[key]-glide.from[key])*ease;
      }
      if(t<1)redraw();else glide=null;
    }else if(!selected){
      pose.angle+= (target-pose.angle)*(motion.matches?1:1-Math.exp(-dt/.36));
      if(Math.abs(target-pose.angle)>.00005)redraw();
    }
    const c=Math.cos(pose.angle),s=Math.sin(pose.angle);
    camera.position.set(pose.r*c,pose.y,pose.r*s);
    camera.lookAt(camera.position.x+Math.cos(pose.yaw)*s+Math.sin(pose.yaw)*c,
      pose.y+pose.pitch,camera.position.z-Math.cos(pose.yaw)*c+Math.sin(pose.yaw)*s);
    renderer.render(scene,camera);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.fov=portrait()?70:56;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);redraw();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  function pick(e:PointerEvent){
    const rect=canvas.getBoundingClientRect();
    point.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(point,camera);const hit=ray.intersectObjects(pickable,false)[0];
    return hit?targets.get(hit.object):undefined;
  }
  let drag:{x:number;y:number;moved:boolean}|null=null;
  const events=new AbortController(), options={signal:events.signal};
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:false};
  },options);
  canvas.addEventListener("pointermove",e=>{
    if(!drag){canvas.style.cursor=pick(e)?"pointer":"grab";return;}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<6&&!drag.moved)return;
    if (!drag.moved) back();
    drag = { x: e.clientX, y: e.clientY, moved: true };
    moveTo(target + (Math.abs(dx)>Math.abs(dy)?dx:dy)*(portrait()?.0042:.0022));
  },options);
  canvas.addEventListener("pointerup",e=>{
    if(drag&&!drag.moved){const hit=pick(e);if(hit&&hit===selected)onOpen(hit.index);else if(hit)focus(hit);else back();}
    drag=null;
  },options);
  canvas.addEventListener("pointercancel",()=>{drag=null;},options);
  canvas.addEventListener("wheel",e=>{
    e.preventDefault();
    if (back()) return;
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    moveTo(target - e.deltaY * unit * .0016);
  },{...options,passive:false});
  return {step,back,dispose(){
    disposed=true;events.abort();observer.disconnect();cancelAnimationFrame(frame);
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();
  }};
}
