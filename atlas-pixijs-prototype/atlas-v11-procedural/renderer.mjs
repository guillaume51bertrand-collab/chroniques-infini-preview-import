import * as PIXI from 'https://cdn.jsdelivr.net/npm/pixi.js@8.17.1/dist/pixi.mjs';
import { generateWorld, validateWorld } from './engine.mjs';

const $=id=>document.getElementById(id);
const BIOMES=[
 {name:'Forêt ancestrale',key:'forest',paths:['../../atlas-biomes/biome-forest/forest-01.webp','../../atlas-biomes/biome-forest/forest-02.webp','../../atlas-biomes/biome-forest/forest-03.webp','../../atlas-biomes/biome-forest/forest-04.webp','../../atlas-biomes/biome-forest/forest-05.webp']},
 {name:'Grand Désert',key:'desert',paths:[ '../../atlas-pixijs-prototype/assets/biomes/desert/desert-01.webp','../../atlas-pixijs-prototype/assets/biomes/desert/desert-02.webp','../../atlas-pixijs-prototype/assets/biomes/desert/desert-03.webp','../../atlas-pixijs-prototype/assets/biomes/desert/desert-04.webp','../../atlas-pixijs-prototype/assets/biomes/desert/desert-05.webp']},
 {name:'Plaines ancestrales',key:'plains',paths:['../../atlas-biomes/biome-plain/plaines-01-prairies-anciennes.webp','../../atlas-biomes/biome-plain/plaines-02-rivieres-et-ruines.webp','../../atlas-biomes/biome-plain/plaines-03-menhirs-anciens.webp','../../atlas-biomes/biome-plain/plaines-04-cercles-de-pierre.webp','../../atlas-biomes/biome-plain/plaines-05-grandes-etendues.webp']},
 {name:'Terres gelées',key:'ice',paths:['../../atlas-pixijs-prototype/assets/biomes/ice-01-vallee-aurores.png','../../atlas-pixijs-prototype/assets/biomes/ice-02-lac-glaces-brisees.png','../../atlas-pixijs-prototype/assets/biomes/ice-03-hautes-terres.png','../../atlas-pixijs-prototype/assets/biomes/ice-04-grand-lac-polaire.png','../../atlas-pixijs-prototype/assets/biomes/ice-05-foret-boreale.png']},
 {name:'Marais et tourbières',key:'marsh',paths:['../../atlas-biomes/biome-marsh/marais-01-clairiere-tourbeuse.webp','../../atlas-biomes/biome-marsh/marais-02-sentier-des-marais.webp','../../atlas-biomes/biome-marsh/marais-03-clairiere-des-eaux.webp','../../atlas-biomes/biome-marsh/marais-04-tourbiere-verdoyante.webp','../../atlas-biomes/biome-marsh/marais-05-racines-et-nenuphars.webp']},
 {name:'Océan et archipels',key:'ocean',paths:['../../atlas-biomes/biome-ocean/ocean-01-lagon-turquoise.webp','../../atlas-biomes/biome-ocean/ocean-02-recif-turquoise.webp','../../atlas-biomes/biome-ocean/ocean-03-fonds-marins-antiques.webp','../../atlas-biomes/biome-ocean/ocean-04-ruines-et-hauts-fonds.webp','../../atlas-biomes/biome-ocean/ocean-05.webp']},
 {name:'Terres volcaniques',key:'volcanic',paths:['../../atlas-biomes/biome-volcan/volcanique-01-caldera.webp','../../atlas-biomes/biome-volcan/volcanique-02-basalt-lave.webp','../../atlas-biomes/biome-volcan/volcanique-03-champs-de-fissures.webp','../../atlas-biomes/biome-volcan/volcanique-04-rivieres-de-lave.webp','../../atlas-biomes/biome-volcan/volcanique-05-cendres-et-roches.webp']}
];
const biomeNames=BIOMES.map(b=>b.name);
const host=$('stage'),app=new PIXI.Application();
await app.init({resizeTo:host,background:'#0c110c',antialias:true,autoDensity:true,resolution:Math.min(devicePixelRatio||1,2)});
host.appendChild(app.canvas);
const worldLayer=new PIXI.Container();app.stage.addChild(worldLayer);
const roomLayer=new PIXI.Container();worldLayer.addChild(roomLayer);
let world=null,selected=null,zoom=1,pan={x:0,y:0},drag=null,playerDrag=null;

const textures=new Map(),biomeByName=new Map(BIOMES.map(b=>[b.name,b]));
const spriteManifestUrl=new URL('../../atlas-v9-manifest.json',import.meta.url);
const spriteAssetUrl=asset=>asset?.url?new URL(asset.url,spriteManifestUrl).href:null;
const spriteManifestPromise=fetch(spriteManifestUrl).then(r=>{if(!r.ok)throw new Error('Catalogue des sprites indisponible');return r.json()}).then(data=>new Map((data.assets||[]).map(a=>[a.id,a]))).catch(error=>{console.error(error);status('Catalogue des sprites indisponible',true);return new Map()});
function sendToHost(type,payload){if(window.parent!==window)window.parent.postMessage({type,payload},location.origin)}
function publishWorld(){if(world)sendToHost('atlas:world-updated',world)}
async function placeInteractiveSprite(payload){
 if(!world||!payload||typeof payload!=='object')return;
 const room=world.rooms.find(r=>r.id===String(payload.roomId||''));
 const spriteId=String(payload.spriteId||'');
 const manifest=await spriteManifestPromise;
 const asset=manifest.get(spriteId);
 if(!room||!asset)return;
 world.sprites=Array.isArray(world.sprites)?world.sprites:[];
 const px=Number.isFinite(Number(payload.position?.x))?Math.max(0,Math.min(1,Number(payload.position.x))):0.5;const py=Number.isFinite(Number(payload.position?.y))?Math.max(0,Math.min(1,Number(payload.position.y))):0.5;const item={id:String(payload.id||('SPR-'+Date.now()+'-'+Math.random().toString(36).slice(2,7))),roomId:room.id,spriteId,name:String(payload.name||asset.name).slice(0,120),description:String(payload.description||'').slice(0,1200),position:{x:px,y:py},assetPath:'atlas-v9-assets/'+asset.filename,category:asset.category,placedAt:new Date().toISOString()};
 world.sprites=world.sprites.filter(x=>x.id!==item.id);
 world.sprites.push(item);
 render();
 sendToHost('atlas:sprite-placed',item);
 publishWorld();
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==window.parent)return;
 const data=event.data||{};
 if(data.type==='atlas:place-sprite')placeInteractiveSprite(data.payload);
 if(data.type==='atlas:restore-world'&&data.payload?.schema==='atlas-v11-world/1'){
  world=data.payload;world.sprites=Array.isArray(world.sprites)?world.sprites:[];const startRoom=world.rooms[0];if(startRoom){world.player={roomId:startRoom.id,position:{x:.5,y:.5}};selected=startRoom.id;}else{ensurePlayer();selected=world.player.roomId;}render();if(selected)selectRoom(selected);publishWorld();status(world.rooms.length+' pièces restaurées · position de départ réinitialisée · '+world.teleportPairs.length+' paires · réseau connecté');
 }
});

const status=(s,bad=false)=>{$('status').textContent=s;$('status').style.color=bad?'#ff9b8e':'#c5d69c'};
async function loadTexture(path){if(!textures.has(path)){textures.set(path,PIXI.Assets.load(path).catch(()=>null));}return textures.get(path);}
function fit(){if(!world)return;const w=world.mapLayout.width,h=world.mapLayout.height;const scale=Math.min((app.screen.width-60)/w,(app.screen.height-60)/h,1.15);zoom=Math.max(.12,scale);worldLayer.scale.set(zoom);worldLayer.position.set((app.screen.width-w*zoom)/2,(app.screen.height-h*zoom)/2);pan={x:worldLayer.x,y:worldLayer.y};}
function roomRect(room){const {x,y}=room.position;const {width,height}=room.dimensions;return {x,y,width,height};}
function portalLocalPosition(room,pid){
 const i=(room.portalIds||[]).indexOf(pid);if(i<0)return {x:room.dimensions.width/2,y:room.dimensions.height/2};
 const sides=['top','right','bottom','left'],side=sides[i%4],lane=Math.floor(i/4);
 const fraction=.28+.44*((lane+1)/(Math.ceil(room.portalIds.length/4)+1));
 return side==='top'?{x:room.dimensions.width*fraction,y:12}:
  side==='bottom'?{x:room.dimensions.width*fraction,y:room.dimensions.height-12}:
  side==='left'?{x:12,y:room.dimensions.height*fraction}:{x:room.dimensions.width-12,y:room.dimensions.height*fraction};
}
function ensurePlayer(){
 if(!world)return;
 if(!world.player||!world.rooms.some(r=>r.id===world.player.roomId)){
  const first=world.rooms[0];world.player={roomId:first.id,position:{x:.5,y:.5}};
 }
 const p=world.player.position||{};
 world.player.position={x:Math.max(0,Math.min(1,Number.isFinite(Number(p.x))?Number(p.x):.5)),y:Math.max(0,Math.min(1,Number.isFinite(Number(p.y))?Number(p.y):.5))};
}
function drawWalls(g,room,r){
 const folders={'Forêt ancestrale':'forest','Grand Désert':'desert','Plaines ancestrales':'ancestral-plains','Terres gelées':'ice','Marais et tourbières':'marsh','Océan et archipels':'ocean','Terres volcaniques':'volcanic'};
 const folder=folders[room.biome];if(!folder)return;
 const root='../assets/atlas-v11-sprites/'+folder+'/';
 const ocean=room.biome==='Océan et archipels';
 const files=ocean?{h:'rempart-horizontal-ocean.png',v:'rempart-vertical-ocean.png',a:'angle-ocean.png'}:{h:'rempart-horizontal.png',v:'rempart-vertical.png',a:'angle.png'};
 const add=(file,x,y,w,h,rotation=0)=>loadTexture(root+file).then(tex=>{
  if(!tex||!g.parent)return;
  const s=new PIXI.Sprite(tex);s.anchor.set(.5);s.position.set(x,y);s.width=w;s.height=h;s.rotation=rotation;s.zIndex=5;g.addChild(s);
 });
 const t=42;
 add(files.h,r.width/2,4,r.width,t);
 add(files.h,r.width/2,r.height-4,r.width,t,Math.PI);
 add(files.v,4,r.height/2,t,r.height);
 add(files.v,r.width-4,r.height/2,t,r.height,Math.PI);
 const corner=54;
 add(files.a,4,4,corner,corner,0);
 add(files.a,r.width-4,4,corner,corner,Math.PI/2);
 add(files.a,r.width-4,r.height-4,corner,corner,Math.PI);
 add(files.a,4,r.height-4,corner,corner,-Math.PI/2);
}
function drawRoom(room){
 const r=roomRect(room),g=new PIXI.Container();g.sortableChildren=true;g.position.set(r.x,r.y);g.eventMode='static';g.cursor='pointer';g.hitArea=new PIXI.Rectangle(0,0,r.width,r.height);
 const base=new PIXI.Graphics().rect(0,0,r.width,r.height).fill({color:0x263126}).stroke({color:0xb5a77f,width:3});g.addChild(base);
 const label=BIOMES.find(b=>b.name===room.biome);const index=(Number(room.id.slice(-4))-1)%5;const path=label?.paths[index]||label?.paths[0];
 loadTexture(path).then(tex=>{if(!tex||!g.parent)return;const s=new PIXI.Sprite(tex);s.width=r.width-16;s.height=r.height-16;s.position.set(8,8);g.addChildAt(s,1);});
 drawWalls(g,room,r);
 // Les ouvertures sont des points d'accès aux portails, jamais des passages physiques.

 const portalFolders={
  'Forêt ancestrale':'forest',
  'Grand Désert':'desert',
  'Plaines ancestrales':'ancestral-plains',
  'Terres gelées':'ice',
  'Marais et tourbières':'marsh',
  'Océan et archipels':'ocean',
  'Terres volcaniques':'volcanic'
 };
 const portalFiles={
  'Forêt ancestrale':'portail-topdown.png',
  'Grand Désert':'portail-topdown.png',
  'Plaines ancestrales':'portail-topdown.png',
  'Terres gelées':'portail-topdown.png',
  'Marais et tourbières':'portail-topdown.png',
  'Océan et archipels':'portal-ocean-topdown.png',
  'Terres volcaniques':'portail-topdown.png'
 };
 const sides=['top','right','bottom','left'];
 const portals=room.portalIds||[];
 portals.forEach((pid,i)=>{
  const side=sides[i%4];
  const lane=Math.floor(i/4);
  const fraction=.28+.44*((lane+1)/(Math.ceil(portals.length/4)+1));
  const p=side==='top'?{x:r.width*fraction,y:0}:side==='bottom'?{x:r.width*fraction,y:r.height}:side==='left'?{x:0,y:r.height*fraction}:{x:r.width,y:r.height*fraction};
  const pair=world.teleportPairs.find(x=>x.endpoints.some(e=>e.id===pid));
  const endpoint=pair?.endpoints.find(e=>e.id===pid);
  const folder=portalFolders[room.biome];
  const file=portalFiles[room.biome];
  if(!folder||!file)return;
  const path='../assets/atlas-v11-sprites/'+folder+'/'+file;
  loadTexture(path).then(tex=>{
   if(!tex||!g.parent)return;
   const portal=new PIXI.Sprite(tex);
   const portalSize=Math.min(108,Math.max(58,Math.min(r.width,r.height)*.24));
   const aspect=tex.width/tex.height||1;
   portal.width=aspect>=1?portalSize:portalSize*aspect;
   portal.height=aspect>=1?portalSize/aspect:portalSize;
   portal.anchor.set(.5);
   portal.position.set(p.x,p.y);
   portal.eventMode='static';
   portal.cursor='pointer';
   portal.hitArea=new PIXI.Circle(0,0,Math.max(portal.width,portal.height)*.52);
   portal.on('pointertap',event=>{
    event.stopPropagation();
    if(!endpoint)return;
    const destination=endpoint.destinationRoomId;
    const target=world.rooms.find(x=>x.id===destination);
    if(target){
     const arrival=portalLocalPosition(target,endpoint.destinationPortalId);
     world.player={roomId:destination,position:{x:arrival.x/target.dimensions.width,y:arrival.y/target.dimensions.height}};
     render();
     selectRoom(destination);
     const centerX=target.position.x+target.dimensions.width/2;
     const centerY=target.position.y+target.dimensions.height/2;
     worldLayer.position.set(app.screen.width/2-centerX*zoom,app.screen.height/2-centerY*zoom);
     pan={x:worldLayer.x,y:worldLayer.y};
    }
    sendToHost('atlas:portal-traversed',{portalId:pid,pairId:pair?.id,fromRoomId:room.id,toRoomId:destination,player:world.player});publishWorld();
   });
   g.addChild(portal);
  });
 });
 (world.sprites||[]).filter(item=>item.roomId===room.id).forEach(async item=>{
  const manifest=await spriteManifestPromise,asset=manifest.get(item.spriteId);if(!asset)return;
  const tex=await loadTexture(spriteAssetUrl(asset));if(!tex||!g.parent)return;
  const sprite=new PIXI.Sprite(tex),size=Math.min(r.width,r.height)*.42;
  sprite.anchor.set(.5,1);sprite.width=size;sprite.height=size;sprite.position.set(r.width*(item.position?.x??0.5),r.height*(item.position?.y??0.72));
  sprite.eventMode='static';sprite.cursor='pointer';
  sprite.on('pointertap',event=>{
   event.stopPropagation();
   sendToHost('atlas:archiviste-interaction',{spriteId:item.spriteId,name:item.name||asset.name,assetPath:'atlas-v9-assets/'+asset.filename,assetType:asset.category,roomId:room.id,roomName:room.name||room.id,biome:room.biome,roomDimensions:{width:r.width,height:r.height},localPosition:{x:item.position?.x??0.5,y:item.position?.y??0.5},worldPosition:{x:room.position.x+r.width*(item.position?.x??0.5),y:room.position.y+r.height*(item.position?.y??0.5)},observedDetails:[item.description].filter(Boolean)});
  });
  sprite.zIndex=2;g.addChild(sprite);
 });
 if(world.player?.roomId===room.id){
  const pos=world.player.position||{x:.5,y:.5};
  const px=r.width*Math.max(0,Math.min(1,Number(pos.x)||.5));
  const py=r.height*Math.max(0,Math.min(1,Number(pos.y)||.5));
  const marker=new PIXI.Container();marker.position.set(px,py);marker.zIndex=50;marker.eventMode='static';marker.cursor='grab';marker.hitArea=new PIXI.Circle(0,0,25);
  marker.addChild(new PIXI.Graphics().circle(0,0,24).stroke({color:0xffe6a1,width:3,alpha:.45}));
  marker.addChild(new PIXI.Graphics().circle(0,0,17).fill({color:0xf4d18a,alpha:.16}).stroke({color:0xffd66e,width:3,alpha:.95}));
  marker.addChild(new PIXI.Graphics().circle(0,0,8).fill({color:0xffe6a1,alpha:.9}).stroke({color:0x70451d,width:2}));
  marker.on('pointerdown',event=>{event.stopPropagation();playerDrag={room,container:g,marker};marker.cursor='grabbing';});
  const tag=new PIXI.Text({text:'VOUS ÊTES ICI',style:{fontFamily:'Arial',fontSize:10,fill:'#fff2d1',fontWeight:'bold',stroke:{color:'#172016',width:3}}});
  tag.anchor.set(.5,0);tag.position.set(0,17);marker.addChild(tag);g.addChild(marker);
 }
 const title=new PIXI.Text({text:room.id+' · '+room.biome,style:{fontFamily:'Arial',fontSize:13,fill:'#fff2d1',fontWeight:'bold',stroke:{color:'#172016',width:4}}});title.position.set(8,8);title.zIndex=10;g.addChild(title);
 g.on('pointertap',event=>{selectRoom(room.id);if(!playerDrag){const local=g.toLocal(event.global);world.player={roomId:room.id,position:{x:Math.max(0,Math.min(1,local.x/r.width)),y:Math.max(0,Math.min(1,local.y/r.height))}};render();publishWorld();}});roomLayer.addChild(g);return g;
}
function render(){
 ensurePlayer();roomLayer.removeChildren();for(const room of world.rooms)drawRoom(room);fit();renderLists();
}
function renderLists(){
 $('rooms').innerHTML=world.rooms.map(r=>'<div class="room-card '+(selected===r.id?'active':'')+'" data-room="'+r.id+'"><b>'+r.id+'</b> · '+r.biome+'<small>'+r.dimensions.width+' × '+r.dimensions.height+' · '+r.portalIds.length+' portail(s)</small></div>').join('');
 $('rooms').querySelectorAll('[data-room]').forEach(el=>el.onclick=()=>selectRoom(el.dataset.room));
 $('pairs').innerHTML=world.teleportPairs.map(p=>'<div class="room-card"><b>'+p.id+'</b><small>'+p.endpoints[0].roomId+' ⇄ '+p.endpoints[1].roomId+' · téléportation</small></div>').join('');
}
function selectRoom(id){selected=id;const r=world.rooms.find(x=>x.id===id);if(!r)return;renderLists();$('roomInfo').innerHTML='<b>'+r.id+'</b><br>'+r.biome+'<br>Dimensions : '+r.dimensions.width+' × '+r.dimensions.height+' ('+r.dimensions.shape+')<br>Périmètre : fermé<br>Ouvertures : '+r.portalIds.length+' accès de téléportation<br><br>'+r.portalIds.map(pid=>{const p=world.teleportPairs.find(x=>x.endpoints.some(e=>e.id===pid));const e=p.endpoints.find(x=>x.id===pid);return '<div>'+pid+' → '+e.destinationRoomId+'</div>';}).join('');}
function generate(){
 const [min,max]=$('dims').value.split(',').map(Number);const requestedCount=Number($('count').value)||12;const count=Math.max(2,Math.min(500,Math.floor(requestedCount)));$('count').value=String(count);const seed=Number($('seed').value)||1;
 try{world=generateWorld({roomCount:count,seed,biomes:biomeNames,dimensionRange:{min,max},mapGap:30});world.sprites=[];const check=validateWorld(world);if(!check.valid)throw new Error(check.errors.join(' '));selected=world.rooms[0].id;world.player={roomId:selected,position:{x:.5,y:.5}};render();selectRoom(selected);status(count+' pièces · '+world.teleportPairs.length+' paires · réseau connecté · max 5 portails/pièce');publishWorld();}catch(e){status(e.message,true);console.error(e);}
}
$('generate').onclick=()=>{$('seed').value=String((Number($('seed').value)+1)>>>0);generate();};
$('fit').onclick=fit;
$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')generate()});
app.stage.eventMode='static';app.stage.hitArea=app.screen;
app.stage.on('pointerdown',e=>{if(e.target===app.stage)drag={x:e.global.x-worldLayer.x,y:e.global.y-worldLayer.y};});
app.stage.on('pointermove',e=>{if(playerDrag){const local=playerDrag.container.toLocal(e.global);const room=playerDrag.room;const x=Math.max(0,Math.min(room.dimensions.width,local.x)),y=Math.max(0,Math.min(room.dimensions.height,local.y));playerDrag.marker.position.set(x,y);world.player={roomId:room.id,position:{x:x/room.dimensions.width,y:y/room.dimensions.height}};}else if(drag){worldLayer.position.set(e.global.x-drag.x,e.global.y-drag.y);pan={x:worldLayer.x,y:worldLayer.y};}});
app.stage.on('pointerup',()=>{drag=null;if(playerDrag){playerDrag.marker.cursor='grab';playerDrag=null;publishWorld();}});app.stage.on('pointerupoutside',()=>{drag=null;if(playerDrag){playerDrag.marker.cursor='grab';playerDrag=null;publishWorld();}});
app.canvas.addEventListener('wheel',e=>{e.preventDefault();const factor=e.deltaY<0?1.08:.92;zoom=Math.max(.12,Math.min(2.5,zoom*factor));worldLayer.scale.set(zoom);},{passive:false});
window.addEventListener('resize',()=>{if(world)fit()});
generate();
