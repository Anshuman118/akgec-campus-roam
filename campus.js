'use strict';
const canvas=document.querySelector('#world'), $=id=>document.getElementById(id);
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
const soft=!gl, gfx=soft?canvas.getContext('2d',{alpha:false}):null;
init().catch(e=>{console.error(e);$('error').style.display='grid'});
async function init(){
const V=[],C=[], faces=[], colliders=[], land=[], labels=[], roads=[], greenery=[], photoFaces=[], photoCache=new Map();
// Retain the existing saved layout and coordinates. New plots form a perimeter around A–P.
const legacyMode=new URLSearchParams(location.search).get('layout')==='legacy';
const STORE=legacyMode?'akgec-campus-layout-grid4-v1':'akgec-campus-marked-v2';
const DB_SLOT=legacyMode?'active-grid4':'active-marked-v2';
const GRID=[['Q','R','S','T','U','V'],['W','A','B','C','D','X'],['Y','E','F','G','H','Z'],['AA','I','J','K','L','AB'],['AC','M','N','O','P','AD'],['AE','AF','AG','AH','AI','AJ']];
const west=legacyMode?-176:-246, left=west-10, span=186-left;
const GRID_LINES=[-180,-120,-60,0,60,120,180], GRID_HALF=180, GRID_CELL=60;
const plotCenters=GRID.flatMap((row,r)=>row.map((name,c)=>({name,x:-150+c*60,z:-150+r*60})));
function availablePlot(){let ordered=[...plotCenters.filter(p=>p.name.length>1||p.name.charCodeAt(0)>80),...plotCenters.filter(p=>p.name.length===1&&p.name.charCodeAt(0)<=80)];let found=ordered.find(p=>layout.every(o=>!inside(selectedShape(o),p.x,p.z,15))&&Math.abs(p.x)>8);return found?[found.x,found.z]:[150,150]}

let defaultLayout=[
{id:'gate',name:'Main Entrance',kind:'gate',x:0,z:90,floors:2},
{id:'b1',name:'Connected Academic Block',kind:'tall',x:0,z:-90,floors:6},
{id:'admin',name:'Administration Block',kind:'admin',x:-30,z:30,floors:3},
{id:'b2',name:'Circular Pillars Block',kind:'two',x:30,z:-30,floors:4},
{id:'garden',name:'F Garden',kind:'garden',x:-30,z:-30,floors:2}
].map(o=>({...o,rotation:0,width:100,depth:100,height:100,windows:'standard',material:'original',color:null}));

const copy=o=>JSON.parse(JSON.stringify(o));
const limit=(n,a,b,def)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):def;
const gardenSize={'garden-west':[20,24],'garden-east':[25,20],'garden-csit':[60,54]};
const linear=o=>o?.kind==='wall'||o?.kind==='steelGate';
const kinds=['car','lamp','steelGate','wall','parking','canteen','mechanical','hostel','arc','guard','library','csit','one','two','three','four','generic','photo','tree','road','gate','tall','admin','garden'];const isBuilding=o=>!!o&&!['car','lamp','steelGate','wall','tree','road','gate','garden','parking'].includes(o.kind);
const photoSides=['front','back','left','right','roof'];
function cleanPhoto(p){let sideData={};for(let side of photoSides){let data=p?.faces?.[side];if(typeof data==='string'&&data.length<=500000&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(data))sideData[side]=data}return {width:limit(p?.width,4,70,24),depth:limit(p?.depth,4,55,16),height:limit(p?.height,3,45,12),faces:sideData}}
function cleanLayout(list){if(!Array.isArray(list)||list.length>60||!list.length)return null;const seen=new Set();return list.filter(o=>o&&kinds.includes(o.kind)&&typeof o.id==='string'&&!seen.has(o.id)&&(seen.add(o.id),true)).map(o=>({id:o.id.slice(0,60), name:String(o.name||'Object').slice(0,45),kind:o.kind,x:limit(o.x,west,176,0),z:limit(o.z,west,176,0),rotation:limit(o.rotation,0,359,0),...(o.kind==='steelGate'?{open:o.open===true}:{}),width:o.kind==='steelGate'?limit(o.width,2,24,6):linear(o)?limit(o.width,1,100,20):limit(o.width,45,170,100),depth:linear(o)?limit(o.depth,.2,1.5,.4):limit(o.depth,45,220,100),height:o.kind==='wall'&&Number(o.height)===4?3:linear(o)?limit(o.height,.5,6,2.4):limit(o.height,55,150,100),floors:Math.round(limit(o.floors,['guard','canteen','parking'].includes(o.kind)?1:2,8,3)),windows:['standard','fewer','more','none'].includes(o.windows)?o.windows:'standard',material:['original','brick','smooth','concrete'].includes(o.material)?o.material:'original',color:typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:null,...(o.kind==='photo'?{photo:cleanPhoto(o.photo)}:{})}));}
// The published default is independently editable; local saved layouts are personal.
defaultLayout=cleanLayout(legacyMode?[
  {
    "id": "gate",
    "name": "Main Entrance",
    "kind": "gate",
    "x": -2,
    "z": 110,
    "floors": 2,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "b1",
    "name": "Connected Academic Block",
    "kind": "tall",
    "x": 26,
    "z": -133,
    "floors": 6,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 150,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "admin",
    "name": "Administration Block",
    "kind": "admin",
    "x": -30,
    "z": 30,
    "floors": 3,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "b2",
    "name": "Circular Pillars Block",
    "kind": "two",
    "x": 29,
    "z": -29,
    "floors": 4,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "garden",
    "name": "F Garden",
    "kind": "garden",
    "x": -23,
    "z": -95,
    "floors": 2,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "obj-my3nhwpl-m06g",
    "name": "CSIT",
    "kind": "generic",
    "x": -5,
    "z": -163,
    "rotation": 270,
    "width": 125,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": null
  },
  {
    "id": "obj-my3nno4p-4rsf",
    "name": "CSIT",
    "kind": "generic",
    "x": 46,
    "z": -109,
    "rotation": 90,
    "width": 100,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "fewer",
    "material": "brick",
    "color": null
  },
  {
    "id": "obj-my3nvpuq-tl39",
    "name": "CSIT",
    "kind": "generic",
    "x": 54,
    "z": -90,
    "rotation": 180,
    "width": 135,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": null
  },
  {
    "id": "obj-my3nxpyk-mdq9",
    "name": "CSIT",
    "kind": "generic",
    "x": 76,
    "z": -102,
    "rotation": 90,
    "width": 170,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": null
  },
  {
    "id": "obj-my3o0z3p-xvw8",
    "name": "CSIT",
    "kind": "generic",
    "x": 7,
    "z": -176,
    "rotation": 0,
    "width": 170,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": null
  },
  {
    "id": "obj-my3o25bl-b0fj",
    "name": "CSIT",
    "kind": "generic",
    "x": 24,
    "z": -161,
    "rotation": 90,
    "width": 170,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": null
  }
]:[
  {
    "id": "gate",
    "name": "Main Entrance",
    "kind": "gate",
    "x": -165,
    "z": -91,
    "rotation": 145,
    "width": 48,
    "depth": 58,
    "height": 100,
    "floors": 2,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "guard",
    "name": "Guard Room",
    "kind": "guard",
    "x": -139.865,
    "z": -85.473,
    "rotation": 66,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 1,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "admin",
    "name": "Administration Block",
    "kind": "admin",
    "x": -90.541,
    "z": -43.919,
    "rotation": 145,
    "width": 82,
    "depth": 140,
    "height": 100,
    "floors": 3,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "library",
    "name": "Central Library",
    "kind": "library",
    "x": -72,
    "z": -17,
    "rotation": 53,
    "width": 100,
    "depth": 155,
    "height": 100,
    "floors": 4,
    "windows": "standard",
    "material": "brick",
    "color": "#6b6766"
  },
  {
    "id": "lecture",
    "name": "Lecture Theatres",
    "kind": "arc",
    "x": 9,
    "z": 18,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 135,
    "floors": 3,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "garden-west",
    "name": "Library Garden",
    "kind": "garden",
    "x": -125,
    "z": -85,
    "rotation": 35,
    "width": 135,
    "depth": 150,
    "height": 150,
    "floors": 2,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "garden-east",
    "name": "Triangle Garden",
    "kind": "garden",
    "x": -8.446,
    "z": -2.703,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 2,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "garden-csit",
    "name": "CS-IT Garden",
    "kind": "garden",
    "x": 80.068,
    "z": 44.257,
    "rotation": 0,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 2,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "csit",
    "name": "CS-IT Block",
    "kind": "csit",
    "x": 125,
    "z": 94.595,
    "rotation": 9,
    "width": 100,
    "depth": 100,
    "height": 150,
    "floors": 6,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "parking",
    "name": "Main Gate Parking",
    "kind": "parking",
    "x": -173,
    "z": -98,
    "rotation": 324,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 1,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "canteen",
    "name": "Canteen",
    "kind": "canteen",
    "x": -48.649,
    "z": -62.162,
    "rotation": 282,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 1,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "mechanical",
    "name": "Mechanical Block",
    "kind": "mechanical",
    "x": 6.419,
    "z": -24.324,
    "rotation": 41,
    "width": 100,
    "depth": 100,
    "height": 100,
    "floors": 3,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "hostel",
    "name": "Girls’ Hostel",
    "kind": "hostel",
    "x": 116,
    "z": -4,
    "rotation": 195,
    "width": 100,
    "depth": 100,
    "height": 130,
    "floors": 6,
    "windows": "standard",
    "material": "original",
    "color": "#965743"
  },
  {
    "id": "obj-my492i5j-i3r0",
    "name": "Brick Wall 1",
    "kind": "wall",
    "x": 33,
    "z": -62,
    "rotation": 28,
    "width": 100,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my493z5u-r42f",
    "name": "Brick Wall 2",
    "kind": "wall",
    "x": -54,
    "z": -108,
    "rotation": 27,
    "width": 100,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my494pfo-yg9i",
    "name": "Brick Wall 3",
    "kind": "wall",
    "x": 69,
    "z": -20,
    "rotation": 114,
    "width": 44,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my496v8l-65gb",
    "name": "Brick Wall 4",
    "kind": "wall",
    "x": 113,
    "z": 24,
    "rotation": 30,
    "width": 100,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my497yea-hxul",
    "name": "Brick Wall 5",
    "kind": "wall",
    "x": 80,
    "z": -18,
    "rotation": 116,
    "width": 41.5,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my499w18-i1qg",
    "name": "New Building 1",
    "kind": "generic",
    "x": 154,
    "z": -29,
    "rotation": 20,
    "width": 170,
    "depth": 155,
    "height": 150,
    "floors": 5,
    "windows": "standard",
    "material": "original",
    "color": null
  },
  {
    "id": "obj-my4a05v2-ns2r",
    "name": "Steel Gate 1",
    "kind": "steelGate",
    "x": -167,
    "z": -93,
    "rotation": 146,
    "width": 11.5,
    "depth": 1.5,
    "height": 1.6,
    "floors": 3,
    "windows": "standard",
    "material": "original",
    "color": null,
    "open": false
  },
  {
    "id": "obj-my4a3i2b-66ey",
    "name": "Steel Gate 2",
    "kind": "steelGate",
    "x": 92,
    "z": -42,
    "rotation": 114,
    "width": 12,
    "depth": 0.8,
    "height": 5.3,
    "floors": 3,
    "windows": "standard",
    "material": "original",
    "color": null,
    "open": false
  },
  {
    "id": "obj-my4a563i-oi9x",
    "name": "Brick Wall 6",
    "kind": "wall",
    "x": 107,
    "z": -77,
    "rotation": 112,
    "width": 66,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  },
  {
    "id": "obj-my4a8sid-llsw",
    "name": "Brick Wall 7",
    "kind": "wall",
    "x": -125,
    "z": -117,
    "rotation": 152,
    "width": 60,
    "depth": 1.5,
    "height": 3,
    "floors": 3,
    "windows": "standard",
    "material": "brick",
    "color": "#965743"
  }
]);
if(!legacyMode&&defaultLayout[0]?.x===0&&defaultLayout[0]?.z===90)defaultLayout=[{"id":"gate","name":"Main Entrance","kind":"gate","x":-164.527,"z":-91.216,"rotation":145,"floors":2,"width":48,"depth":58,"height":100,"windows":"standard","material":"original","color":"#965743"},{"id":"guard","name":"Guard Room","kind":"guard","x":-139.865,"z":-85.473,"rotation":66,"floors":1,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":"#965743"},{"id":"admin","name":"Administration Block","kind":"admin","x":-90.541,"z":-43.919,"rotation":145,"floors":3,"width":82,"depth":140,"height":100,"windows":"standard","material":"original","color":"#965743"},{"id":"library","name":"Central Library","kind":"library","x":-62.838,"z":0,"rotation":53,"floors":4,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":"#965743"},{"id":"lecture","name":"Lecture Theatres","kind":"arc","x":8.108,"z":21.284,"rotation":0,"floors":2,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":"#965743"},{"id":"garden-west","name":"Library Garden","kind":"garden","x":-33.784,"z":-13.851,"rotation":0,"floors":2,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":null},{"id":"garden-east","name":"Triangle Garden","kind":"garden","x":-8.446,"z":-2.703,"rotation":0,"floors":2,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":null},{"id":"garden-csit","name":"CS-IT Garden","kind":"garden","x":80.068,"z":44.257,"rotation":0,"floors":2,"width":100,"depth":100,"height":100,"windows":"standard","material":"original","color":null},{"id":"csit","name":"CS-IT Block","kind":"csit","x":125,"z":94.595,"rotation":9,"floors":6,"width":100,"depth":100,"height":150,"windows":"standard","material":"brick","color":"#965743"},{"id":"parking","kind":"parking","name":"Main Gate Parking","x":-178.041,"z":-91.89,"rotation":324,"floors":1,"width":100,"height":100,"depth":100,"windows":"standard","material":"original","color":null},{"id":"canteen","kind":"canteen","name":"Canteen","x":-48.649,"z":-62.162,"rotation":282,"floors":1,"width":100,"height":100,"depth":100,"windows":"standard","material":"original","color":"#965743"},{"id":"mechanical","kind":"mechanical","name":"Mechanical Block","x":6.419,"z":-24.324,"rotation":41,"floors":3,"width":100,"height":100,"depth":100,"windows":"standard","material":"original","color":"#965743"},{"id":"hostel","kind":"hostel","name":"Girls’ Hostel","x":103.041,"z":-35.473,"rotation":118,"floors":4,"width":100,"height":100,"depth":100,"windows":"standard","material":"original","color":"#965743"}];
if(!legacyMode && location.protocol!=='file:'){
 try{
  const res=await fetch('./campus-map-layout.json',{cache:'no-cache'});
  if(res.ok){const published=cleanLayout(await res.json());if(published?.length)defaultLayout=published}
 }catch{} // Embedded campus is available offline.
}
for(const o of defaultLayout)if(o.kind==='wall')o.height=3;
let layout=copy(defaultLayout),activeSpec=null,windowIndex=0,sceneVersion=0;
const editorEnabled=new URLSearchParams(location.search).get('editor')==='1';
if(!editorEnabled)$('editToggle').style.display='none';
if(editorEnabled)try{const raw=localStorage.getItem(STORE);if(raw){const saved=cleanLayout(JSON.parse(raw));if(saved)layout=saved}}catch(_){}
function layoutDB(mode,value){return new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('Storage not available'));return}let req=indexedDB.open('akgec-campus-builder-v3',1);req.onupgradeneeded=()=>{let db=req.result;if(!db.objectStoreNames.contains('layouts'))db.createObjectStore('layouts')};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Storage blocked'));req.onsuccess=()=>{let db=req.result;try{let tx=db.transaction('layouts',mode),st=tx.objectStore('layouts'),q=mode==='readwrite'?st.put(value,DB_SLOT):st.get(DB_SLOT),result;q.onsuccess=()=>result=q.result;tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=()=>{db.close();reject(tx.error)};tx.onabort=()=>{db.close();reject(tx.error||Error('Aborted'))}}catch(e){db.close();reject(e)}}})}
if(editorEnabled)try{const stored=await layoutDB('readonly');if(stored){const valid=cleanLayout(JSON.parse(stored));if(valid)layout=valid}}catch(_){}
// Add the new landmarks to pre-expansion local saves once. Preserve personal edits.
if(!legacyMode){
 const stamp=layout.some(o=>o.id==='mechanical'||o.id==='canteen');
 if(!stamp&&layout.some(o=>o.id==='lecture')&&!localStorageSafe()){
  for(const item of defaultLayout)if(['parking','canteen','hostel','mechanical'].includes(item.kind)&&!layout.some(o=>o.id===item.id))layout.push(copy(item));
  for(const item of layout)if(!item.color&&(isBuilding(item)||item.kind==='gate'))item.color='#965743';
 }
}
function localStorageSafe(){try{return localStorage.getItem(STORE+'-expanded')==='1'}catch{return false}}
function transformPoint(p){if(!activeSpec)return p;const o=activeSpec,a=o.rotation*Math.PI/180,x=p[0]*o.width/100,z=p[2]*o.depth/100;return [o.x+x*Math.cos(a)-z*Math.sin(a),p[1]*o.height/100,o.z+x*Math.sin(a)+z*Math.cos(a)]}
function gridAt(x,z){return GRID[Math.max(0,Math.min(5,Math.floor((z+180)/60)))][Math.max(0,Math.min(5,Math.floor((x+180)/60)))]}
function gridSpan(x,z,w,d){let a=gridAt(x-w*.35,z-d*.25),b=gridAt(x+w*.35,z+d*.25);return a===b?a:a+'–'+b}

const rgb=h=>{h=h.replace('#','');return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255]};
const brickKeys=new Set(['a76550','8f5140','a46653','965e4d','9a5d4b','94533f','9b6651','9c604a','955a48','aa6c55','a7624a','ad6e5d','bf925e','b87964','9f6758','b98454','8e5b4d','a65f4c','bf8164','cfba98','963f32','ae6553','b07b65','a87661']);
const tone=(hex,k=1)=>{let original=rgb(hex),o=activeSpec;if(o&&(brickKeys.has(hex)||['8c8e86','a9a99e','935643'].includes(hex))&&(isBuilding(o)||o.kind==='gate')){let override=o.color||(o.material==='concrete'?'#9ba6a8':o.material==='smooth'?'#d1c8b6':o.material==='brick'?'#965743':null);if(override){let mul=hex==='8f5140'||hex==='8e5b4d'?.80:hex==='b07b65'||hex==='a87661'?1.13:1;original=rgb(override).map(v=>Math.min(1,v*mul));}}return original.map(v=>Math.min(1,v*k))};
let seed=573;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function face(vertices,col){if(activeSpec)vertices=vertices.map(transformPoint);const center=vertices.reduce((r,p)=>[r[0]+p[0]/vertices.length,r[1]+p[1]/vertices.length,r[2]+p[2]/vertices.length],[0,0,0]);let y=vertices[0][1];let flat=vertices.every(p=>Math.abs(p[1]-y)<.001);faces.push({vertices,center,col,ground:flat&&y<.085,y})}
function tri(a,b,c,col){if(soft){face([a,b,c],col);return}V.push(...transformPoint(a),...transformPoint(b),...transformPoint(c));C.push(...col,...col,...col)}
function quad(a,b,c,d,col){if(soft){face([a,b,c,d],col);return}tri(a,b,c,col);tri(a,c,d,col)}
function wallQuad(a,b,c,d,col){if(!soft){quad(a,b,c,d,col);return}let width=Math.hypot(b[0]-a[0],b[2]-a[2]),height=Math.abs(d[1]-a[1]);if(width<4||height<4){quad(a,b,c,d,col);return}let nx=Math.ceil(width/2.4),ny=Math.ceil(height/2.4);function p(u,v){return [a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v,a[2]+(b[2]-a[2])*u+(d[2]-a[2])*v]}for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){let u=i/nx,v=j/ny,u2=(i+1)/nx,v2=(j+1)/ny;quad(p(u,v),p(u2,v),p(u2,v2),p(u,v2),col)}}
function box(x,y,z,w,h,d,color,k=1){let a=x-w/2,b=x+w/2,c=y+h,e=z-d/2,f=z+d/2;wallQuad([a,y,f],[b,y,f],[b,c,f],[a,c,f],tone(color,k));wallQuad([b,y,e],[a,y,e],[a,c,e],[b,c,e],tone(color,k*.71));wallQuad([b,y,f],[b,y,e],[b,c,e],[b,c,f],tone(color,k*.76));wallQuad([a,y,e],[a,y,f],[a,c,f],[a,c,e],tone(color,k*.91));quad([a,c,f],[b,c,f],[b,c,e],[a,c,e],tone(color,k*1.10));quad([a,y,e],[b,y,e],[b,y,f],[a,y,f],tone(color,k*.52))}
function cylinder(x,y,z,r1,r2,h,col,n=12){let top=[],bottom=[];for(let i=0;i<n;i++){let a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;let shade=.78+.20*Math.cos(a-.5);let p=[x+Math.cos(a)*r1,y,z+Math.sin(a)*r1],q=[x+Math.cos(b)*r1,y,z+Math.sin(b)*r1],r=[x+Math.cos(b)*r2,y+h,z+Math.sin(b)*r2],t=[x+Math.cos(a)*r2,y+h,z+Math.sin(a)*r2];quad(p,q,r,t,tone(col,shade));top.push(t);bottom.push(p);if(!soft){tri(t,r,[x,y+h,z],tone(col,1.05));tri(p,[x,y,z],q,tone(col,.66))}}if(soft){face(top,tone(col,1.05));face(bottom,tone(col,.66))}}
function ellipsoid(x,y,z,rx,ry,rz,col,n=10,m=6){if(soft){n=Math.min(n,10);m=Math.min(m,5)}for(let j=0;j<m;j++){let phi=-Math.PI/2+j*Math.PI/m,phi2=-Math.PI/2+(j+1)*Math.PI/m;for(let i=0;i<n;i++){let a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI;const p=(lat,lon)=>[x+rx*Math.cos(lat)*Math.cos(lon),y+ry*Math.sin(lat),z+rz*Math.cos(lat)*Math.sin(lon)];quad(p(phi,a),p(phi,b),p(phi2,b),p(phi2,a),tone(col,.76+.19*Math.sin(phi)+.14*Math.cos(a-.5)));}}}
function flat(x,z,w,d,color,y=.025){quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],tone(color))}
function shadow(x,z,w,d){ellipsoid(x,.024,z,w/2,.002,d/2,'526b39',16,2)}
function path(x,z,w,d,type='road'){const road=type==='road';box(x,0,z,w,.075,d,road?'777b75':'b7a99a');roads.push({x,z,w,d,type});if(road){if(d>w){for(let v=z-d/2+2;v<z+d/2-1;v+=7)flat(x,v,.10,2.8,'ede3bc',.081)}else{for(let v=x-w/2+2;v<x+w/2-1;v+=7)flat(v,z,2.8,.10,'ede3bc',.081)}}}
function sidewalk(x,z,w,d){path(x,z,w,d,'path')}
function tree(x,z,scale=1,kind=0){shadow(x+.6,z+.5,4*scale,2.4*scale);cylinder(x,.08,z,.18*scale,.10*scale,2.4*scale,'68533b',8);if(kind===1){cylinder(x,1.1*scale,z,1.45*scale,.05*scale,4.2*scale,'496e46',10);cylinder(x,2.4*scale,z,1.1*scale,.04*scale,3.4*scale,'608c4d',10)}else{ellipsoid(x,3.2*scale,z,1.7*scale,1.8*scale,1.5*scale,kind===2?'6d8846':'547c42');ellipsoid(x+.8*scale,3.01*scale,z+.3*scale,1.1*scale,1.2*scale,1.1*scale,'63864c');ellipsoid(x-.6*scale,3.6*scale,z-.25*scale,1.0*scale,1.2*scale,1.0*scale,'73934c')}if(!soft&&kind!==1){
 for(let j=0;j<11;j++){
 const a=j*2.4+x,h=(2.85+.15*j+.39*Math.sin(z+j*7))*scale,r=(1.42+.34*Math.cos(j*z))*(j>8?.65:1)*scale;
 let u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
 if(j<5)beamBetween([x,1.36*scale,z],[u,h,v],.109*scale,'5d5138');
 ellipsoid(u,h,v,(.68+.23*Math.cos(j))*scale,(.73+.17*Math.sin(j))*scale,.83*scale,['466d38','577e39','668647','719050'][j%4],7,4)
 }
}greenery.push([x,z,scale])}
function bush(x,z,s=1,color='658a44'){ellipsoid(x,.35*s,z,.65*s,.5*s,.55*s,color,8,4)}
function bench(x,z,rot=false){let w=rot?.45:2,d=rot?2:.45;box(x,.43,z,w,.15,d,'8d5a32');for(let side of [-1,1]) box(x+(rot?0:side*.7),.09,z+(rot?side*.7:0),.12,.40,.12,'3b4948');box(x+(rot?-.21:0),.73,z+(rot?0:-.21),rot?.10:2,.31,rot?2:.10,'926b42')}
function lamp(x,z){cylinder(x,.07,z,.095,.065,4.4,'374b4c',8);box(x+.34,4.35,z,.75,.12,.17,'35494b');box(x+.61,4.29,z,.21,.11,.23,'fff0bc')}
function addLand(name,x,z,w,d,tx,tz,yaw,desc){let o={name,x,z,w,d,tx,tz,yaw,desc,visited:false};land.push(o);return o}
function label(text,x,y,z){labels.push({text,x,y,z})}
function sign(x,y,z,w,h,text,front=true){box(x,y,z,w,h,.16,'ded2ba');box(x,y+.10,z+(front?.10:-.10),w-.12,h-.20,.045,'244b48');label(text,x,y+h*.65,z+(front?.24:-.24))}
function building(name,x,z,w,d,floors,style,tx,tz,yaw){let base=.23,fh=3.15,h=fh*floors,brick=style==='light'?'cfba98':style==='hostel'?'bf8164':'a65f4c',trim='ede0c5';
shadow(x+1.8,z+1.5,w+4,d+3);box(x,0,z,w+.55,.25,d+.55,'a7a18a');box(x,base,z,w,h,d,brick);colliders.push({x,z,w:w+.5,d:d+.5});
box(x,h+base,z,w+.65,.38,d+.65,trim);box(x,h+base+.35,z,w+.25,.18,d+.25,'963f32');box(x,h+base+.53,z,w-.45,.36,d-.45,'ae6553');
for(let floor=0;floor<floors;floor++){let yy=base+floor*fh;
box(x,yy+.13,z,w+.13,.19,d+.13,trim);box(x,yy+fh-.32,z,w+.16,.13,d+.16,'c99472');
const wm=activeSpec?.windows||'standard',factor=wm==='more'?1.6:wm==='fewer'?.6:wm==='none'?0:1,nx=factor?Math.max(2,Math.floor(w/3.3*factor)):0,nz=factor?Math.max(1,Math.floor(d/3.4*factor)):0;
for(let i=0;i<nx;i++){let xx=x-w/2+(i+.5)*w/nx; for(let side of [-1,1]){let zz=z+side*(d/2+.045);if(floor===0&&i===Math.floor(nx/2)&&side===1)continue;
box(xx,yy+.80,zz,1.80,1.80,.14,trim);box(xx,yy+.92,zz+side*.082,1.51,1.55,.075,'405b63');box(xx-.34,yy+1.04,zz+side*.13,.56,1.30,.035,'71969e');box(xx+.36,yy+1.04,zz+side*.13,.56,1.30,.035,'557681');box(xx,yy+.89,zz+side*.14,.07,1.64,.05,'d7d0b8');box(xx,yy+.72,zz+side*.11,1.98,.11,.19,'e6d5b7');}}
for(let i=0;i<nz;i++){let zz=z-d/2+(i+.5)*d/nz;for(let side of [-1,1]){let xx=x+side*(w/2+.07);box(xx,yy+.85,zz,.14,1.72,1.70,trim);box(xx+side*.09,yy+1.00,zz,.045,1.44,1.42,'496b77');box(xx+side*.12,yy+1.00,zz,.045,1.44,.08,'e2d3b7')}}
}
for(let side of [-1,1]){let xx=x+side*(w/2-.45);box(xx,.26,z+d/2+.1,.68,h,.38,trim);box(xx,.26,z-d/2-.1,.68,h,.38,trim)}
// Recessed glazed entrance, raised stairs and canopy.
box(x,.27,z+d/2+.10,2.85,2.65,.16,'34525a');box(x,.34,z+d/2+.20,.09,2.45,.05,'c9c0a9');box(x,2.8,z+d/2+1.22,4.8,.42,2.7,trim);for(let side of [-1,1])box(x+side*2,.25,z+d/2+1.96,.32,2.6,.32,trim);for(let i=0;i<3;i++)box(x,.02+i*.075,z+d/2+1.95-i*.46,4.5,.075,.7,'b9ad99');
sign(x,Math.min(h-.25,3.65),z+d/2+.35,Math.min(w-1,8.6),.75,name);
box(x-w*.20,h+base+.65,z-d*.18,w*.16,.55,d*.19,'a79c87');
return addLand(name,x,z,w,d,tx,tz,yaw,style);
}
// All four exteriors are hand-modeled from the four reference photos.
// Positions follow the requested 3 by 3 plan: 1-C, 2-E, 3-G, 4-D.
const BRICK='a76550',BRICK_D='8f5140',CREAM='d7c5a4',GLASS='3a5058',METAL='a9aaa1';
function base(x,z,w,d){shadow(x+1.4,z+1.2,w+3,d+3);box(x,0,z,w+.6,.22,d+.6,'b5a991')}
function exterior(x,z,w,d,h,brick=BRICK,finish=true){
 box(x,.22,z,w,h,d,brick);
 if((finish||activeSpec?.material==='brick')&&!['smooth','concrete'].includes(activeSpec?.material)){
  // Fine, subtly staggered mortar courses and vertical joints, only on visible exterior.
  for(let y=.49;y<h+.12;y+=.57){
    let col=Math.floor(y/.57)%2?'b07b65':'a87661';
    box(x,y,z+d/2+.018,w,.022,.023,col);
    box(x,y,z-d/2-.018,w,.022,.023,col);
    box(x+w/2+.018,y,z,.023,.022,d,col);
    box(x-w/2-.018,y,z,.023,.022,d,col);
    for(let xx=x-w/2+((Math.floor(y/.57)%2)*.62+.6);xx<x+w/2-.25;xx+=1.38)box(xx,y,z+d/2+.031,.023,.52,.018,col)
  }
 }
}
function windowFront(x,y,z,w,h,frame=CREAM,gl=GLASS,recess=false){
 const mode=activeSpec?.windows||'standard';if(mode==='none'||mode==='fewer'&&windowIndex++%2===1)return;
 if(mode==='more'){windowFrontRaw(x-w*.28,y,z,w*.45,h,frame,gl,recess);windowFrontRaw(x+w*.28,y,z,w*.45,h,frame,gl,recess);return}windowFrontRaw(x,y,z,w,h,frame,gl,recess)
}
function windowFrontRaw(x,y,z,w,h,frame=CREAM,gl=GLASS,recess=false){
 box(x,y,z,w+.18,h+.15,.10,frame);box(x,y+.07,z+.065,w,h,.085,gl);
 box(x-w*.23,y+.15,z+.112,w*.37,h-.14,.027,'68868d');
 box(x+w*.24,y+.15,z+.112,w*.38,h-.14,.027,'405760');
 box(x,y+.07,z+.14,.085,h,.05,'b8afa0');box(x,y+h*.49,z+.145,w,.06,.045,'b8afa0');
 if(recess){box(x,y-.09,z+.18,w+.40,.14,.72,'bfaf99');box(x-w/2-.17,y,z+.27,.22,h+.15,.46,frame);box(x+w/2+.17,y,z+.27,.22,h+.15,.46,frame)}
}
function windowSide(x,y,z,w,h,side){const mode=activeSpec?.windows||'standard';if(mode==='none'||mode==='fewer'&&windowIndex++%2===1)return;if(mode==='more'){windowSideRaw(x,y,z-w*.28,w*.45,h,side);windowSideRaw(x,y,z+w*.28,w*.45,h,side);return}windowSideRaw(x,y,z,w,h,side)}
function windowSideRaw(x,y,z,w,h,side){box(x,y,z,.11,h+.18,w+.18,CREAM);box(x+side*.065,y+.075,z,.085,h,w,GLASS);box(x+side*.12,y+.12,z,.04,h-.10,.07,'b8afa0');box(x+side*.125,y+.06,z+w*.24,.035,h-.12,w*.38,'69858b')}
function railLine(x,y,z,w,d=0,col=METAL){
 if(w){for(let i=0;i<3;i++)box(x,y+.23+i*.31,z,w,.045,.06,col);for(let q=-w/2;q<=w/2+.1;q+=1.6)box(x+q,y,z,.055,1.06,.06,col)}
 if(d){for(let i=0;i<3;i++)box(x,y+.23+i*.31,z,.06,.045,d,col);for(let q=-d/2;q<=d/2+.1;q+=1.6)box(x,y,z+q,.06,1.06,.055,col)}
}
function roofEdge(x,z,w,d,h){
 box(x,h,z,w+.16,.17,d+.16,'d0bd9c');
 for(let s of [-1,1]){box(x,h+.16,z+s*d/2,w+.12,.28,.22,BRICK_D);box(x+s*w/2,h+.16,z,.22,.28,d+.15,BRICK_D)}
}
function facade(name,x,z,w,d,h,tx,tz,desc,grid,anchorY){let l=addLand(name,x,z,w,d,tx,tz,0,desc);l.grid=grid;l.top=anchorY||h+.9;label(name,x,Math.min(5.3,h*.55),z+d/2+.6);return l}
function palm(x,z,s=1){
 shadow(x+.5,z+.6,4*s,2*s);cylinder(x,.08,z,.23*s,.13*s,5.7*s,'796544',9);
 for(let i=0;i<7;i++){let a=i*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;let tip=[x+dx*3.1*s,4.75*s,z+dz*3.1*s],mid=[x+dx*1.35*s,6.30*s,z+dz*1.35*s];let col=i%2?'345b36':'466b39';
 tri([x,5.65*s,z],[mid[0]+px*.35*s,mid[1],mid[2]+pz*.35*s],tip,tone(col,1.04));
 tri([x,5.65*s,z],tip,[mid[0]-px*.35*s,mid[1],mid[2]-pz*.35*s],tone(col,.88));
 for(let j=1;j<=5;j++){let f=j/6,xx=x+dx*(.35+f*2.5)*s,zz=z+dz*(.35+f*2.5)*s,yy=(5.9+.43*Math.sin(f*Math.PI)-.9*f)*s;tri([xx,yy,zz],[xx+px*(.66-.25*f)*s+dx*.38*s,yy-.30*s,zz+pz*(.66-.25*f)*s+dz*.38*s],[xx+dx*.67*s,yy-.07*s,zz+dz*.67*s],tone(col,1.07));tri([xx,yy,zz],[xx-px*(.66-.25*f)*s+dx*.38*s,yy-.35*s,zz-pz*(.66-.25*f)*s+dz*.38*s],[xx+dx*.67*s,yy-.07*s,zz+dz*.67*s],tone(col,.96))}
 }
 greenery.push([x,z,s])
}
// Building 1 — connected six-storey towers, cream stairwell ribs and open central gallery.
function buildingOne(x,z){
 const floors=activeSpec?.floors||6,fh=3,h=floors*fh+.8,wingW=13.4,wingD=16,levels=Math.max(2,floors-1),galleryTop=levels*3.2+.28;
 for(let side of [-1,1]){
   let xx=x+side*13.8;base(xx,z,wingW,wingD);exterior(xx,z,wingW,wingD,h,'aa6c55');roofEdge(xx,z,wingW,wingD,h+.26);
   colliders.push({x:xx,z,w:wingW,d:wingD});
   for(let i=0;i<floors;i++){let yy=.30+i*fh;
     for(let k=-1;k<=1;k++){windowFront(xx+k*3.4,yy+.60,z+wingD/2+.13,1.75,1.92,'c3ae8e','42535a',true)}
     for(let k=-1;k<=1;k++)windowSide(xx+side*(wingW/2+.05),yy+.60,z+k*4.3,1.75,1.88,side)
     box(xx,yy+.12,z+wingD/2+.19,wingW,.13,.26,'cab897');
   }
   // Vertical projections and strips that dominate the actual building's silhouette.
   for(let i of [-1,1]){let r=xx+i*(wingW/2-1.2);box(r,.24,z+wingD/2+.17,1.0,h,.70,'bfaf96');box(r,.22,z+wingD/2+.56,.26,h,.16,'d4c0a2')}
   let end=xx+side*(wingW/2-2.1);box(end,.22,z+wingD/2+.81,2.24,h+.10,.9,'b6ab91');for(let i=0;i<floors;i++)box(end,.70+i*fh,z+wingD/2+1.29,.44,1.47,.055,'5f6058');
   railLine(xx,h+.55,z+wingD/2,wingW);railLine(xx,h+.55,z-wingD/2,wingW)
 }
 const centerW=15.2,centerD=10.2,cz=z-2.9;
 base(x,cz,centerW,centerD);box(x,.22,cz-centerD/2+.5,centerW,galleryTop-.18,1.0,'9c8e78');colliders.push({x,z:cz-3,w:centerW,d:4});
 for(let level=0;level<levels;level++){let yy=.22+level*3.2;box(x,yy,cz,centerW,.36,centerD,CREAM);box(x,yy+.1,cz+centerD/2+.18,centerW,.46,.30,CREAM);railLine(x,yy+.55,cz+centerD/2+.36,centerW);for(let k=-1;k<=1;k++)box(x+k*6.5,yy+.35,cz+centerD/2-.15,.65,2.85,.66,'c9b694')}
 box(x,galleryTop,cz,centerW+.6,.48,centerD+.6,CREAM);
 // Tall glazed connector and roof-top service slab.
 box(x+5.2,.25,z-2.0,4.8,h+1.2,5.7,'b3a486');box(x+5.2,.25,z+1.0,3.7,h-.4,.16,'31444c');for(let i=0;i<floors;i++)box(x+5.2,1.0+i*3,z+1.12,3.8,.12,.12,CREAM);box(x+5.2,h+1.45,z-2,5.7,.37,6.4,CREAM);
 cylinder(x+18.5,h+.7,z-5,.07,.045,7.1,'a4aaa4',6);box(x+18.5,h+7.2,z-5,.70,.07,.07,'a4aaa4');
 for(let dt of [-1,1]){tree(x+dt*12,z+13,.9,0);bush(x+dt*17,z+10,.9);}
 facade('Building 1',x,z,42,19,h,x,z+37,'six-storey','C',h+3.2).pitch=.14;
}
// Building 2 — curved terrace, cream cylindrical pillars, large blue-glass bays.
function column(x,z,y,h,r=.42){cylinder(x,y,z,r,r,h,CREAM,12)}
function glazedTower(x,z,w,d,h){
 base(x,z,w,d);brickMass(x,.22,z,w,h,d,'a7624a');roofEdge(x,z,w,d,h+.25);
 for(let yy=.7;yy<h-1.0;yy+=3.8){let n=activeSpec?.windows==='more'?5:activeSpec?.windows==='fewer'?2:3;if(activeSpec?.windows==='none')continue;for(let i=0;i<n;i++){let xx=x+(i-(n-1)/2)*w/n;let ww=w/n-.62;box(xx,yy,z+d/2+.07,ww,3.17,.13,CREAM);box(xx,yy+.18,z+d/2+.16,ww-.35,2.84,.09,'2c4656');for(let k=-3;k<=3;k++)box(xx+k*(ww-.3)/7,yy+.17,z+d/2+.27,.09,2.85,.07,'c7b99d');box(xx,yy+.3,z+d/2+.28,ww-.37,.07,.06,'a79b87');} }
 for(let side of [-1,1]){box(x+side*(w/2-.18),.22,z+d/2+.13,.48,h,.40,CREAM);for(let yy=.8;yy<h-1;yy+=3.8)windowSide(x+side*(w/2+.045),yy,z,1.75,2.65,side)}
 colliders.push({x,z,w,d})
}
function buildingTwo(x,z){
 const fl=activeSpec?.floors||4,h=fl*3.8+1.2,sfl=Math.max(2,fl-1);
 // Stepped glass-clad right wing.
 glazedTower(x+13.1,z-1.7,19.6,18.5,h);
 glazedTower(x+17.8,z-8.3,11.2,11.3,sfl*3.8+1.3);
 // Recessed left side with projecting galleries supported on round columns.
 let lx=x-10.9,lw=24,ld=15.8,lz=z-1.1;
 base(lx,lz,lw,ld);box(lx,.22,lz-ld/2+.5,lw,sfl*3.75+.35,1.1,BRICK_D);
 for(let level=0;level<=sfl;level++){let yy=.22+level*3.75;box(lx,yy,lz,lw,.41,ld,CREAM);if(level>0&&level<sfl)railLine(lx,yy+.43,lz+ld/2+.11,lw);for(let k=0;k<5;k++){let xx=lx-lw/2+1.1+k*(lw-2.2)/4;if(level<sfl){column(xx,lz+ld/2-.52,yy+.41,3.34,.36);column(xx,lz-ld/2+2,yy+.41,3.34,.36)}}}
 // The front distinctive curved balcony slab and colonnade.
 let cx=x-2,cz=z+10.0;
 cylinder(cx,3.55,cz,6.7,6.7,.55,CREAM,32);cylinder(cx,7.18,cz,6.1,6.1,.62,CREAM,32);
 for(let i=0;i<=11;i++){let a=i/11*Math.PI,xx=cx+Math.cos(a)*6.15,zz=cz+Math.sin(a)*6.15;box(xx,.22,zz,.80,3.28,.80,BRICK_D);column(xx,zz,3.47,7.0,.28);if(i<11){let b=(i+1)/11*Math.PI;for(let yy of [4.26,4.58,7.91,8.23]){let a0=[cx+Math.cos(a)*6.15,yy,cz+Math.sin(a)*6.15],a1=[cx+Math.cos(b)*6.15,yy,cz+Math.sin(b)*6.15];quad(a0,a1,[a1[0],yy+.055,a1[2]],[a0[0],yy+.055,a0[2]],tone(METAL))}}}
 for(let k=-2;k<=2;k++)column(cx+k*2.8,cz-2.4,.22,12.4,.34)
 // Front horizontal terraces and red masonry piers.
 for(let y of [3.48,7.23]){box(x+14,y,z+10.0,16.5,.46,3.9,CREAM);railLine(x+14,y+.45,z+12.0,16.5)}
 for(let xx of [x+7,x+13,x+19]){box(xx,.22,z+11.3,.9,3.25,.9,BRICK_D);column(xx,z+11.3,3.6,6.7,.29)}
 for(let i=0;i<5;i++)box(x-2,.02+i*.17,z+16.7-i*.39,6,.17,.5,'c3b29b');
 for(let i=0;i<5;i++)bush(x+12+i*2.35,z+13,.84,'6c8c42');
 let b=facade('Building 2',x,z,46,28,h,x+19,z+37,'columns','E',Math.max(h+1.6,14));b.yaw=-.42;b.pitch=.10;
}
// Building 3 — three-storey ochre building, deep upper gallery and palm-lined lawn.
function buildingThree(x,z){
 const fl=activeSpec?.floors||3,w=34,d=16,h=fl*3.8+1.4,bal=h-3.65;let zz=z-1.8;
 base(x,zz,w,d);exterior(x,zz,w,d,h,'bf925e',false);
 roofEdge(x,zz,w,d,h+.25);box(x+2,h+.12,zz,d*1.8,.32,d+.6,'cbb694');
 for(let level=0;level<fl;level++){let yy=.22+level*3.8;let fh=2.75;
   box(x,yy+.05,zz+d/2+.21,w+.7,.36,1.0,'e1caa7');
   for(let k=-3;k<=3;k++)windowFront(x+k*4.25,yy+.72,zz+d/2+.10,2.65,2.48,'d8bea0','4c7788',false);
   for(let k=-1;k<=1;k++)windowSide(x+w/2+.04,yy+.75,zz+k*4.8,2.65,2.46,1)
 }
 for(let k=-3;k<=3;k++)box(x+k*5.05,.22,zz+d/2+.5,.50,h-.55,.75,'d8bb94');
 // Upper wrap-around deep cornice, balconies and light window panels.
 box(x,bal,zz+d/2+1.23,w+.65,.38,2.6,'e1cbaa');box(x,h-.4,zz+d/2+1.43,w+1.1,.52,3.1,'e6d2b2');railLine(x,bal+.4,zz+d/2+2.46,w+.5);
 for(let k=-3;k<=3;k++)box(x+k*5.1,bal+.37,zz+d/2+2.18,.32,2.85,.32,'c8aa81');
 box(x-17.1,.22,zz+2,1.8,h-1.2,d-3,'d1b190');box(x+16,.22,zz+2,2.15,h+.30,d-2,'b98454');
 colliders.push({x,z:zz,w,d});
 for(let i=0;i<4;i++)palm(x-12+i*8,z+11,1.0+(i%2)*.13);
 for(let j=0;j<9;j++)bush(x-15+j*3.75,z+8.7,.6,'66814b');
 facade('Building 3',x,z,36,24,h,x,z+36,'palms','G',h+1.3).pitch=.08;
}
// Building 4 — red-brick wings, recessed open walkways and the distinctive elevated water tank.
function buildingFour(x,z){
 let fl=activeSpec?.floors||3,w=15,d=15.6,fh=3.4,h=fl*fh+.7;
 for(let side of [-1,1]){let xx=x+side*13.6; base(xx,z,w,d);exterior(xx,z,w,d,h,'ad6e5d');roofEdge(xx,z,w,d,h+.24);colliders.push({x:xx,z,w,d});
   for(let level=0;level<fl;level++){let yy=.22+level*fh;for(let i=-1;i<=1;i++)windowFront(xx+i*4.3,yy+.45,z+d/2+.1,1.8,2.49,'c7b39d','4c5651',false);box(xx,yy+.10,z+d/2+.12,w,.14,.17,'c2a58a');for(let k=-1;k<=1;k++)windowSide(xx+side*(w/2+.05),yy+.52,z+k*4.8,1.6,2.4,side)}
   for(let k=-2;k<=2;k++)box(xx+k*3.15,.22,z+d/2+.27,.50,h,.56,'b87964');for(let i=-2;i<=2;i++)box(xx+i*2.8,h+.37,z+d/2,.15,.43,.18,'9f6758');
 }
 let centralW=12.6,centralD=11.6,cz=z-2.0;
 base(x,cz,centralW,centralD);box(x,.22,cz-centralD/2+.40,centralW,fl*3.4,.8,'8e5b4d');
 for(let level=0;level<=fl;level++){let yy=.22+level*3.45;box(x,yy,cz,centralW,.25,centralD,'beab8e');if(level>0&&level<fl)railLine(x,yy+.28,cz+centralD/2+.1,centralW);if(level<fl){for(let k of [-1,1])box(x+k*5.5,yy+.27,cz+centralD/2-.05,.55,3.17,.55,BRICK_D);}}
 // Octagonal water tank with tapered underside on elevated legs.
 let sx=x+6.2,sz=z-7.5;for(let i=0;i<4;i++){let a=i*Math.PI/2+Math.PI/4;column(sx+Math.cos(a)*1.65,sz+Math.sin(a)*1.65,h+.05,5.25,.30)}
 cylinder(sx,h+5,sz,1.65,3.2,1.6,'a6b4a6',8);cylinder(sx,h+6.6,sz,3.2,3.2,1.9,'bfcbc0',8);cylinder(sx,h+8.5,sz,3.2,1.6,1.0,'c7d0c2',8);cylinder(sx,h+9.5,sz,1.5,1.5,.22,'9daea4',8);box(sx,h+9.71,sz,.85,.21,.85,'687b76');
 // Curved garden beds near the front.
 for(let i=0;i<10;i++){let a=i/9*Math.PI;let xx=x+Math.cos(a)*13,zz=z+11.0+Math.sin(a)*3.6;bush(xx,zz,.72,i%2?'638942':'819d4d');}
 tree(x-16,z+12,.75);tree(x+16,z+12,.76);
 facade('Building 4',x,z,43,22,h,x,z+35,'water tower','D',h+10.6).pitch=.12;
}
function photoAsset(data){
 if(!data)return null;if(photoCache.has(data))return photoCache.get(data);let entry={data,img:new Image(),ready:false,texture:null};photoCache.set(data,entry);entry.img.onload=()=>{entry.ready=true;sceneVersion++};entry.img.onerror=()=>{entry.ready=false;sceneVersion++};entry.img.src=data;return entry
}
function planeNormal(p){let a=p[0],b=p[1],d=p[3],u=b.map((v,i)=>v-a[i]),v=d.map((v,i)=>v-a[i]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]}
function frontFacing(p,n,eye){return n[0]*(eye[0]-p[0][0])+n[1]*(eye[1]-p[0][1])+n[2]*(eye[2]-p[0][2])<0}
function photoSurface(p,data,color){
 let col=tone(color),asset=photoAsset(data);if(!asset){quad(p[0],p[1],p[2],p[3],col);return}
 if(!soft){quad(p[0],p[1],p[2],p[3],col);let points=p.map(transformPoint);photoFaces.push({points,normal:planeNormal(points),asset});return}
 // Perspective-correct-looking tiles for the Canvas2D fallback, with true 3D projection 
 // and near-plane clipping. Each tile joins the scene's depth-sorted draw queue.
 const nx=10,ny=8;function point(u,v){return p[0].map((a,k)=>a+(p[1][k]-a)*u+(p[3][k]-a)*v)}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){let u=i/nx,v=j/ny,u2=(i+1)/nx,v2=(j+1)/ny;face([point(u,v),point(u2,v),point(u2,v2),point(u,v2)],col);let q=faces[faces.length-1];q.asset=asset;q.uv=[[u,v],[u2,v],[u2,v2],[u,v2]];q.normal=planeNormal(q.vertices)}
}
function photoBuilding(o){
 let q=o.photo||cleanPhoto(null),w=q.width,d=q.depth,h=q.height,top=h+.15,low=.15,a=-w/2,b=w/2,e=-d/2,f=d/2,c=q.faces||{};
 shadow(0,.6,w+2,d+2);box(0,0,0,w+.25,.15,d+.25,'a79b87');
 // For each side, the corner order is top-left, top-right, bottom-right, bottom-left
 // as seen from outside, so images are not mirrored when the building is rotated.
 photoSurface([[a,top,f],[b,top,f],[b,low,f],[a,low,f]],c.front,'a9967f');
 photoSurface([[b,top,e],[a,top,e],[a,low,e],[b,low,e]],c.back,'b2a18a');
 photoSurface([[a,top,e],[a,top,f],[a,low,f],[a,low,e]],c.left,'b2a18a');
 photoSurface([[b,top,f],[b,top,e],[b,low,e],[b,low,f]],c.right,'9e8e78');
 photoSurface([[a,top,e],[b,top,e],[b,top,f],[a,top,f]],c.roof,'c2b9a5');
 box(0,0,0,w,.09,d,'827968');colliders.push({x:0,z:0,w,d});
 let n=addLand(o.name,0,0,w,d,0,d/2+Math.max(13,w*.65,h*.95),0,'photo');n.top=top+1.5;n.pitch=Math.min(.22,h/90);label(o.name,0,Math.min(h*.50,5),f+.18)
}
// Reference-driven 3D architecture for the enlarged A–P campus.
const MAT=new Map();
function brickTexture(w,h,color='9b5744'){
 const key=[Math.round(w*10),Math.round(h*10),color].join(':');if(MAT.has(key))return MAT.get(key);
 let width=Math.max(96,Math.min(1024,Math.round(w*48))),height=Math.max(96,Math.min(1024,Math.round(h*48))),c=document.createElement('canvas');c.width=width;c.height=height;let g=c.getContext('2d'),base=rgb(color).map(v=>v*255);g.fillStyle='#b6a38a';g.fillRect(0,0,width,height);
 let sx=width/w,sy=height/h,rowH=Math.max(3,.16*sy),bw=Math.max(8,.42*sx),mortar=Math.max(.6,Math.min(1.6,.018*sx)),n=73;
 const rand=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296};
 for(let row=0,yy=0;yy<height+rowH;row++,yy+=rowH){for(let xx=-bw*(row%2)*.5;xx<width+bw;xx+=bw){let k=.83+rand()*.29;g.fillStyle='rgb('+base.map(v=>Math.round(Math.max(0,Math.min(255,v*k)))).join(',')+')';g.fillRect(xx+mortar/2,yy+mortar/2,bw-mortar,rowH-mortar);g.fillStyle='rgba(255,221,187,.13)';g.fillRect(xx+mortar,yy+mortar,bw-mortar*2,.9);g.fillStyle='rgba(35,18,15,.16)';g.fillRect(xx+mortar,yy+rowH-1.1,bw-mortar*2,.7);}}
 const data=c.toDataURL('image/jpeg',.8);MAT.set(key,data);return data
}
function brickMass(x,y,z,w,h,d,color='a05d4b'){
 // Use small courses in the software renderer and procedural photographic-scale
 // brick maps in the accelerated renderer.
 if(soft){wallQuad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y+h,z+d/2],[x-w/2,y+h,z+d/2],tone(color));wallQuad([x+w/2,y,z-d/2],[x-w/2,y,z-d/2],[x-w/2,y+h,z-d/2],[x+w/2,y+h,z-d/2],tone(color,.78));wallQuad([x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x+w/2,y+h,z-d/2],[x+w/2,y+h,z+d/2],tone(color,.83));wallQuad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x-w/2,y+h,z+d/2],[x-w/2,y+h,z-d/2],tone(color,.91));flat(x,z,w,d,color,y+h);
  // subtle mortar lines on the broad brick façades (no oversized decorative blocks)
  if(Math.max(w,d)>1.2)for(let yy=y+.30;yy<y+h;yy+=.48){let a=x-w/2,b=x+w/2,e=z-d/2-.025,f=z+d/2+.025,t=yy+.017;quad([a,yy,f],[b,yy,f],[b,t,f],[a,t,f],tone('b68f79'));quad([b,yy,e],[a,yy,e],[a,t,e],[b,t,e],tone('a5806a'));quad([a-.025,yy,e],[a-.025,yy,f],[a-.025,t,f],[a-.025,t,e],tone('b68f79'));quad([b+.025,yy,f],[b+.025,yy,e],[b+.025,t,e],[b+.025,t,f],tone('a5806a'))}
 }else{
  let a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h,o=activeSpec,wallColor=o?.color?.slice(1)||color;
  if(o?.material==='concrete'||o?.material==='smooth'){box(x,y,z,w,h,d,color);return}
  photoSurface([[a,t,f],[b,t,f],[b,y,f],[a,y,f]],brickTexture(w,h,wallColor),color);
  photoSurface([[b,t,e],[a,t,e],[a,y,e],[b,y,e]],brickTexture(w,h,wallColor),color);
  photoSurface([[a,t,e],[a,t,f],[a,y,f],[a,y,e]],brickTexture(d,h,wallColor),color);
  photoSurface([[b,t,f],[b,t,e],[b,y,e],[b,y,f]],brickTexture(d,h,wallColor),color);
  flat(x,z,w,d,color,t)
 }
}
function darkWindow(x,y,z,w,h){
 box(x,y,z,w+.22,h+.20,.16,'c3b7a3');box(x,y+.10,z+.09,w,h,.13,'33444a');box(x-w*.245,y+.14,z+.168,w*.44,h-.12,.028,'536b74');box(x+w*.245,y+.14,z+.168,w*.44,h-.12,.028,'405561');box(x,y+.10,z+.185,.085,h,.04,'c8c3b3');box(x,y+.12,z+.185,w,.05,.04,'a3a8a1')
}
function tallReference(x,z){
 const fl=activeSpec?.floors||6,fh=3.25,h=fl*fh+.65,cw=23,cz=z-3.0,wingD=24.5;
 const wings=[{cx:x-28,w:27,d:wingD,high:h,gray:-1},{cx:x+27,w:31,d:wingD+2.5,high:h+.55,gray:1}];
 for(let q of wings){
  base(q.cx,z,q.w,q.d);brickMass(q.cx,.22,z,q.w,q.high,q.d,'a46653');roofEdge(q.cx,z,q.w,q.d,q.high+.24);colliders.push({x:q.cx,z,w:q.w,d:q.d});
  let front=z+q.d/2,side=q.gray,coreX=q.cx+side*(q.w/2-2.0);
  // Massive cream-gray concrete end cores and tall red-brick projecting bays.
  box(coreX,.22,front+.25,4.25,q.high+.2,1.14,'aca99a');
  for(let level=0;level<fl;level++){
   let yy=.25+level*fh;box(coreX-.37,yy+.92,front+.84,.58,1.48,.08,'505650');
   let n=q.w>28?5:4,spacing=(q.w-6.5)/n;
   for(let i=0;i<n;i++){
    let xx=q.cx-side*2.4+(i-(n-1)/2)*spacing;
    // inset windows behind deep brick jambs and extended gray balcony ledges.
    if(activeSpec?.windows!=='none'&&(activeSpec?.windows!=='fewer'||i%2===0)){
     let ww=Math.min(2.25,spacing*.60);if(activeSpec?.windows==='more'){darkWindow(xx-.6,yy+.6,front+.13,ww*.47,2.03);darkWindow(xx+.6,yy+.6,front+.13,ww*.47,2.03)}else darkWindow(xx,yy+.60,front+.13,ww,2.03)
    }
    box(xx,yy+.47,front+.68,Math.min(3.2,spacing-.15),.18,1.1,'c7b9a5');
    brickMass(xx-spacing*.37,yy+.35,front+.35,.36,2.67,.67,'9a5d4b');box(xx-spacing*.36,yy+.33,front+.79,.19,2.78,.14,'d2c6af')
   }
   box(q.cx-side*2.1,yy+.22,front+.28,q.w-4.3,.13,.32,'c9bba7');
   for(let i=-2;i<=2;i++)windowSide(q.cx+side*(q.w/2+.08),yy+.63,z+i*4.1,1.83,1.90,side);
  }
  for(let k=0;k<6;k++){let xx=q.cx-q.w/2+.42+k*(q.w-.84)/5;brickMass(xx,.22,front+.22,.54,q.high,.50,'94533f')}
  // Roof parapets, slender steel railing and a service structure.
  railLine(q.cx,q.high+.55,front-.15,q.w-.4,0,'979892');railLine(q.cx,q.high+.55,z-q.d/2+.15,q.w-.4,0,'979892');
  box(coreX,q.high+.45,z-3,3.2,.47,5.8,'aaab9f');
 }
 // Central corridor deeply recessed, with concrete walkways across several floors.
 let gfl=Math.max(2,fl-1),gTop=gfl*3.25+.30;
 base(x,cz,cw,13.8);brickMass(x,.22,cz-6.4,cw,gTop,.65,'7e5c4c');
 for(let k=0;k<=gfl;k++){let yy=.22+k*fh;box(x,yy,cz,cw,.40,13.8,'bcb49e');box(x,yy+.10,cz+7.0,cw,.39,.26,'c7bda9');if(k>0&&k<gfl)railLine(x,yy+.51,cz+7.20,cw,0,'999a91');if(k<gfl){for(let xx of [x-10.7,x-3.7,x+3.7,x+10.7])box(xx,yy+.40,cz+6.35,.62,2.85,.60,'c4bba6');}}
 // Vertical dark glazing in the central stair/service tower, as in the photo.
 let tc=x+9.0,tH=h+1.8;box(tc,.22,cz-1.2,5.0,tH,7.0,'a89f8b');box(tc,.31,cz+2.42,3.75,tH-.86,.15,'263940');for(let k=0;k<fl;k++){box(tc,.72+k*fh,cz+2.55,3.7,.12,.09,'a7a89e');box(tc-.13,.73+k*fh,cz+2.59,.14,fh-.1,.06,'aba89a')}box(tc,tH+.23,cz-1.2,6.7,.40,8.6,'d2c8b5');
 cylinder(x+36,h+.75,z-7,.055,.035,8.9,'a0a39e',6);box(x+36,h+9.0,z-7,1.1,.10,.08,'a0a39e');
 // Landscape foreground, leaving circulation across the wide grass apron.
 for(let px of [x-33,x-19,x+17,x+34]){tree(px,z+16,.94+rnd()*.26);for(let i=0;i<4;i++)bush(px-2.2+i*1.45,z+13.5,.73,'658547')}
 let n=facade('Connected Academic Block',x,z,86,27,h,x,z+48,'six-storey','B–C',tH+1.5);n.pitch=.10;
}
function administrationReference(x,z){
 const fl=activeSpec?.floors||3,fh=3.8,w=45,d=23,h=fl*fh+.85,front=z+d/2;
 base(x,z,w,d);box(x,.35,z,w,h,d,'8c8e86');colliders.push({x,z,w,d});
 // Gray reinforced-concrete structure with deep horizontal ribbon windows.
 for(let i=0;i<fl;i++){let yy=.35+i*fh;box(x,yy+.05,front+.35,w+.6,.42,.9,'b7b8ae');box(x,yy+3.12,front+.13,w+.8,.42,.68,'a5a69e');
   for(let k=0;k<8;k++){let xx=x+(k-3.5)*5.15,ww=4.2;if(i===0&&Math.abs(xx-x)<6)continue;
    box(xx,yy+.68,front+.075,ww,2.05,.10,'5a5c56');if(activeSpec?.windows!=='none'&&(activeSpec?.windows!=='fewer'||k%2===0)){box(xx,yy+.72,front+.16,ww-.22,1.88,.10,'52626a');for(let m=-1;m<=1;m++)box(xx+m*1.36,yy+.72,front+.26,.12,1.92,.035,'c2c1b6')}
    for(let s of [-1,1])if((k+i)%3===0){box(xx+s*.9,yy+.51,front+.34,.76,.38,.46,'d7d7ce');box(xx+s*.9,yy+.55,front+.59,.63,.26,.04,'777d79')}
   }
   for(let s of [-1,1]){box(x+s*(w/2+.17),yy+.12,z,.43,.36,d+.6,'a5a69e');for(let k=-2;k<=2;k++)windowSide(x+s*(w/2+.04),yy+.74,z+k*4.15,2.75,1.82,s)}
 }
 for(let k=0;k<=8;k++){let xx=x-w/2+.22+k*(w-.44)/8;box(xx,.36,front+.18,.52,h,.54,'a3a69f')}
 box(x,h+.35,z,w+1.4,.40,d+1.0,'b2b2a8');box(x,h+.78,z,w+.6,.38,d+.4,'92948a');
 // Red-brick end returns and the raised front entrance with twin wide stairs.
 for(let s of [-1,1]){brickMass(x+s*(w/2-.55),.37,z-1.7,1.3,h-1.3,d-.8,'955a48');box(x+s*(w/2-.5),h+.22,z-1.2,1.6,.44,d+.2,'abad9f')}
 let stairW=13,stairH=1.85,stairD=7.0,sy=.22;
 box(x,.22,front+1.55,stairW,stairH,4.4,'8d9289');
 for(let i=0;i<10;i++){let yy=i*.17;box(x,.12,front+7.9-i*.68,stairW-1.2,yy+.16,.72,'b6b6ac')}
 for(let side of [-1,1]){for(let i=0;i<10;i++)box(x+side*(stairW/2-.32),.10,front+7.95-i*.69,.45,.23+i*.17,.74,'c8c9bd');box(x+side*(stairW/2-.36),2.05,front+2.10,.63,3.6,.61,'b6b9ad')}
 box(x,5.65,front+2.15,stairW+.7,.55,4.8,'c1c2b6');box(x,6.18,front+2.19,stairW+.35,.32,4.6,'93988b');box(x,2.09,front+.15,6.5,3.15,.16,'394a48');for(let s of [-1,0,1])box(x+s*2.0,2.19,front+.25,.13,2.9,.06,'9fa39a');
 // Low planters and shaped ornamental shrubs framing the staircase.
 for(let side of [-1,1]){for(let i=0;i<6;i++){let xx=x+side*(9+i*2.1);box(xx,.04,front+5.7,.90,.25,.90,'a38971');ellipsoid(xx,.75,front+5.7,.58,.84,.58,'587849',10,6)}tree(x+side*15.7,front+10.4,1.14)}
 let a=facade('Administration Block',x,z,w,31,h,x,z+38,'administration','J',h+1.5);a.pitch=.075;
}
function beamBetween(a,b,t,color){
 // 3D square-section metal beam with arbitrary endpoints.
 let v=b.map((q,i)=>q-a[i]),len=Math.hypot(...v);if(len<.001)return;let u=v.map(q=>q/len),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],f=cross(u,Math.abs(u[1])>.9?[1,0,0]:[0,1,0]),nf=Math.hypot(...f);f=f.map(q=>q/nf*t/2);let g=cross(u,f),p=(v,s,k)=>v.map((q,i)=>q+f[i]*s+g[i]*k),aa=[p(a,-1,-1),p(a,1,-1),p(a,1,1),p(a,-1,1)],bb=[p(b,-1,-1),p(b,1,-1),p(b,1,1),p(b,-1,1)];for(let j=0;j<4;j++)quad(aa[j],aa[(j+1)%4],bb[(j+1)%4],bb[j],tone(color,.85+(j%2)*.12))
}
let gateSignTexture=null;
function entranceSign(){
 if(gateSignTexture)return gateSignTexture;let c=document.createElement('canvas');c.width=1440;c.height=180;let g=c.getContext('2d'),gr=g.createLinearGradient(0,0,c.width,c.height);gr.addColorStop(0,'#d6c4a9');gr.addColorStop(.5,'#b9a98e');gr.addColorStop(1,'#c5b49a');g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);g.strokeStyle='#93857070';g.lineWidth=2;for(let x=200;x<c.width;x+=220){g.beginPath();g.moveTo(x,0);g.lineTo(x,c.height);g.stroke()}g.font='bold 50px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#6f665b';g.shadowOffsetX=2;g.shadowOffsetY=3;g.shadowBlur=2;g.fillStyle='#fcf8ee';g.fillText('Ajay Kumar Garg Engineering College',c.width/2,c.height/2);gateSignTexture=c.toDataURL('image/jpeg',.92);return gateSignTexture
}
function gateReference(x,z){
 const columns=[-40,-29,-18,-9,9,18,29,40],high=10.6,depth=13.5;
 for(let px of columns){for(let dz of [-depth/2,depth/2]){
  brickMass(x+px,.15,z+dz,1.48,high,1.48,'965e4d');box(x+px,high+.10,z+dz,1.66,.16,1.66,'bca18b');box(x+px,0,z+dz,2,.21,2,'b7a896');colliders.push({x:x+px,z:z+dz,w:1.6,d:1.6});
 }}
 // Open steel lattice canopy, across both N and O.
 for(let zoff=-depth/2-1;zoff<=depth/2+1;zoff+=1.0)box(x,high+.31,z+zoff,85,.11,.11,'333e3b');
 for(let xx=-42;xx<=42;xx+=1.3)box(x+xx,high+.34,z,.10,.13,depth+2.0,'333e3b');
 for(let s of [-1,1]){box(x,high+.13,z+s*(depth/2+1),86,.32,.18,'28342f');box(x+s*42.7,high+.19,z,.18,.25,depth+2,'28342f')}
 for(let k=-40;k<40;k+=8){beamBetween([x+k,high+.45,z-depth/2-1],[x+k+8,high+.45,z+depth/2+1],.09,'303730');beamBetween([x+k,high+.45,z+depth/2+1],[x+k+8,high+.45,z-depth/2-1],.09,'303730')}
 // Beige panel with the actual college name, attached above the left piers.
 let bx=x-24.5,bw=35,bh=3.35,by=6.75,bz=z+depth/2+1.02;box(bx,by,bz,bw,bh,.21,'c5b39a');photoSurface([[bx-bw/2,by+bh,bz+.12],[bx+bw/2,by+bh,bz+.12],[bx+bw/2,by,bz+.12],[bx-bw/2,by,bz+.12]],entranceSign(),'c5b39a');
 for(let s of [-1,1]){let xx=x+s*25.5;brickMass(xx,.1,z+8.5,30,2.18,.65,'9b6651');box(xx,2.31,z+8.5,30.15,.18,.82,'b49c82');for(let k=0;k<9;k++){let u=xx-13.1+k*3.28;box(u,1.31,z+8.88,.78,.82,.04,'594f43');box(u,1.30,z+8.96,.16,.83,.05,'b09a87')}}
 // Security booth on the side, leaving the roadway unobstructed.
 if(legacyMode)for(let s of [-1,1]){let xx=x+s*14.5;brickMass(xx,.15,z-1.1,5.8,3.25,5.0,'9c604a');box(xx,3.4,z-1.1,6.45,.24,5.65,'b58a6c');box(xx,1.25,z+1.46,2.5,1.25,.09,'516a6d');colliders.push({x:xx,z:z-1.1,w:5.8,d:5.0});}
 let n=addLand('Main Entrance',x,z,86,16,x,z+26,0,'gate');n.top=high+1.3;n.pitch=.08;label('Main Entrance',x,5.1,z+8.2);
}
function gardenReference(x,z){
 // F garden is a traditional open lawn bounded by a clipped hedge and trees, with
 // an accessible perimeter path and two benches. No invented parking.
 let w=46,d=46;flat(x,z,w,d,'6e9850',.011);for(let i=0;i<8;i++)flat(x,z-d/2+3+i*5.8,w,2.9,'79a257',.014);
 for(let s of [-1,1]){sidewalk(x+s*(w/2-1.1),z,2.0,d);sidewalk(x,z+s*(d/2-1.1),w,2.0);for(let i=0;i<10;i++){let zz=z-d/2+4+i*4.1;if(Math.abs(zz-z)<3.5)continue;bush(x+s*(w/2-3.1),zz,.75,'527c3d')}for(let i=0;i<10;i++){let xx=x-w/2+4+i*4.1;if(Math.abs(xx-x)<3.5)continue;bush(xx,z+s*(d/2-3.1),.75,'527c3d')}}
 for(let xx of [x-18,x,x+18])for(let zz of [z-18,z+18])tree(xx,zz,1.05+(Math.abs(xx-x)?0:.18),0);
 for(let zz of [z-12,z+12]){bench(x-18,zz,true);bench(x+18,zz,true)}
 for(let s of [-1,1]){lamp(x+s*20.1,z);lamp(x,z+s*20.1)}
 let n=addLand('F Garden',x,z,w,d,x,z+26,0,'garden');n.top=1.5;label('Garden',x,.8,z+8);
}


function markedGarden(o){
 const sites={
 'garden-west':[657,794,[[652,756],[669,765],[688,770],[667,827],[635,824],[631,811]]],
 'garden-east':[732,827,[[725,790],[773,849],[738,840],[703,838]]],
 'garden-csit':[994,966,[[953,881],[986,897],[1085,971],[1061,1029],[910,1014],[910,966]]]};
 let [cx,cz,poly]=sites[o.id],P=poly.map(([x,z])=>[(x-cx)*50/148,(z-cz)*50/148]);
 const fill=(s,y,c)=>P.forEach(([x,z],i)=>{let [u,v]=P[(i+1)%P.length];tri([0,y,0],[x*s,y,z*s],[u*s,y,v*s],tone(c))});
 fill(1,.003,'527e3e');fill(.94,.009,'88b75a');
 P.forEach(([x,z],i)=>{let [u,v]=P[(i+1)%P.length],n=Math.ceil(Math.hypot(u-x,v-z)/2.5);for(let j=0;j<n;j++)if(Math.abs(j/n-.5)>.13)bush(.94*(x+(u-x)*j/n),.94*(z+(v-z)*j/n),.7,'406c34');if(i%2===0||o.id==='garden-csit')tree(x*.74,z*.74,o.id==='garden-csit'?1.2:.82)});
 bench(0,2);if(o.id==='garden-csit'){bench(-10,5);bench(11,5);tree(4,-5,1.3)}
 let [w,d]=gardenSize[o.id];let n=addLand(o.name,0,0,w,d,0,5,0,'garden');n.outline=P;n.top=1;label(o.name,0,1,0)
}
function campusLibrary(o){
 const w=32,d=22,f=o.floors,h=f*3.65;
 base(0,0,w,d);box(0,.21,0,w,h,d,'a9a99e');colliders.push({x:0,z:0,w,d});
 for(let i=0;i<f;i++){
 let y=.3+3.65*i;box(0,y+3.2,0,w+.8,.36,d+.9,'d1d0c6');
 for(let k=-3;k<=3;k++){let x=k*4.45;if(!i&&!k)continue;
 if(o.windows!=='none'){box(x,y+.42,11.07,3.83,2.12,.14,'29383a');for(let t=-2;t<=2;t++)box(x+t*.91,y+.42,11.18,.062,2.12,.08,'88483c');box(x,y+1.94,11.19,3.83,.08,.09,'87493a');box(x,y+.33,11.15,4,.12,.36,'cfcec5')}
 if(i===1&&Math.abs(k)===2){box(x,y+.15,11.42,1.16,.8,.53,'dddcd2');box(x,y+.26,11.72,.62,.55,.06,'555c5a')}
 }
 for(let side of [-1,1])for(let j=-2;j<=2;j++)windowSide(side*16,y+.54,j*3.9,2.85,1.9,side)
 }
 for(let i=-3.5;i<4;i++)box(i*4.45,.18,11.45,.49,h,.82,'c7c6bb');
 box(0,h+.24,0,33,.55,23,'c3c2b8');box(0,.2,11.18,4.2,3.15,.25,'27383a');
 for(let k of [-1,1]){box(k*2.66,.08,12.3,.64,5.8,2.7,'bdbcb2');tree(k*12,15,1.6);bush(k*10,15,1.5)}
 box(0,4.02,12.3,5.8,1.72,2.7,'b6b3a6');box(0,5.7,12.4,6.3,.32,3.2,'d0cfc4');
 let c=document.createElement('canvas');c.width=720;c.height=100;let g=c.getContext('2d');g.fillStyle='#938d7c';g.fillRect(0,0,720,100);g.font='bold 60px Arial';g.textAlign='center';g.fillStyle='#fff7df';g.fillText('CENTRAL LIBRARY',360,72);
 photoSurface([[-2.52,5.16,13.68],[2.52,5.16,13.68],[2.52,4.44,13.68],[-2.52,4.44,13.68]],c.toDataURL(),'a9a693');
 facade(o.name,0,0,w,d,h,0,22,'library','',h+1).pitch=.1
}
function theatres(o){
 // Elliptical arc opening toward both gardens. Each bay has its own collision box.
 const mech=o.kind==='mechanical',start=mech?-.66:-1.32,sweep=mech?1.32:2.8;
 const pt=(t,r,y)=>mech?[(39+r)*Math.sin(t),y,-36+(39+r)*Math.cos(t)]:[(23+r)*Math.sin(t)-2,y,-9+(22+r)*Math.cos(t)],h=o.floors*3.65,N=22;
 for(let j=0;j<N;j++){
 let a=start+sweep*j/N,b=a+sweep/N;
 function band(r,s,y,c){quad(pt(a,r,y),pt(b,r,y),pt(b,s,y),pt(a,s,y),tone(c))}
 function wall(r,y,v,c){quad(pt(a,r,y),pt(b,r,y),pt(b,r,v),pt(a,r,v),tone(c,.9+.09*Math.sin(a)))}
 for(let r of [-5,5]){wall(r,0,h,'a7624a');for(let i=0;i<o.floors;i++){
 let y=i*3.65;if(o.windows!=='none'&&(o.windows!=='fewer'||j%2===0))wall(r*1.01,y+.72,y+2.92,'344e58');
 wall(r*1.025,y+3.25,y+3.6,'e2cdad');band(r,r*1.1,y+3.25,'d0bc9f')}
 let p=pt(a,r,0);cylinder(p[0],0,p[2],.19,.19,h,'dec5a2',6)}
 band(-5.5,5.5,h+.05,'ddcdb3');for(let t of [a,b])if(j===0||j===N-1)quad(pt(t,-5,0),pt(t,5,0),pt(t,5,h),pt(t,-5,h),tone('935643'));
 let p=pt((a+b)/2,0,0);colliders.push({x:p[0],z:p[2],w:mech?2.75:3.9,d:10,angle:-(a+b)/2})
 }
 if(mech){box(0,.1,8.1,4,3,.3,'263e41');box(0,3.1,9,6,.3,2.8,'e3d4ba')}else{box(-2,.1,7.87,4,3,.3,'263e41');box(-2,3.1,6.9,6,.3,2.8,'e3d4ba');
 }let n=mech?addLand(o.name,0,0,56,21,0,15,0,'mechanical'):addLand(o.name,0,0,56,35,-2,-7,Math.PI,'lecture');n.outline=[];for(let i=0;i<=N;i++){let p=pt(start+sweep*i/N,5,0);n.outline.push([p[0],p[2]])}for(let i=N;i>=0;i--){let p=pt(start+sweep*i/N,-5,0);n.outline.push([p[0],p[2]])}n.top=h+1;n.pitch=.08;label(o.name,mech?0:-2,4,mech?8.6:7)
}
function csitBlock(o){
 let l=land.length,b=labels.length;
 for(let [x,z,w,d] of [[-16,11,41,22],[15,2,24,17],[15,-15,24,18],[31,-5,9,32],[-6,1,15,11],[-25,1,17,9]])building(o.name,x,z,w,d,o.floors,'brick',0,0,0);
 land.length=l;labels.length=b;
 box(-12,.1,-6,5,3.2,.35,'273f46');box(-12,3.2,-7,7,.38,3.5,'ead3ac');
 for(let x of [-15,-9])cylinder(x,0,-8,.23,.23,3.2,'e9d9bc');
 let n=addLand(o.name,0,0,73,47,-12,-17,Math.PI,'csit');n.outline=[[-36.5,0],[-33.5,0],[-33.5,-3.5],[-13.5,-3.5],[-13.5,-4.5],[3,-4.5],[3,-24],[27,-24],[27,-21],[35.5,-21],[35.5,11],[27,11],[27,10.5],[4.5,10.5],[4.5,22],[-36.5,22]];n.top=o.floors*3.15+1.5;n.pitch=.19;label(o.name,-12,4,-6.3)
}


function entranceParking(o){
 flat(0,0,128,15,'626a6b',.034);
 for(let side of [-1,1]){
  flat(0,side*7.35,128,.14,'e5e0ca',.048);
  for(let j=-21;j<=21;j++){let x=j*2.96;if(side===1&&Math.abs(x-11)<6)continue;
   flat(x,side*5, .095,4.6,'f6f2db',.055);
   if(j%5===0&&j<21&&Math.abs(x-11)>7){
    let cx=x+1.48,z=side*5;
    box(cx,.23,z,1.8,.67,3.95,['b9c8ce','34566e','97473e','d5d1c4'][Math.abs(j)%4]);
    box(cx,.89,z,1.59,.59,2.35,'354952');box(cx,1.47,z,1.6,.09,2.2,'c4c8c4');
    for(let k of [-1,1])for(let h of [-1,1])box(cx+k*.85,.06,z+h*1.25,.22,.49,.57,'272c2e');
    colliders.push({x:cx,z,w:1.8,d:4})
   }
  }
 }
 for(let x of [-60,-31,35,60])lamp(x,-7);
 let n=addLand(o.name,0,0,128,15,-20,0,Math.PI/2,'parking');n.top=2;label(o.name,0,2,0)
}
function markedBuilding(o){
 const cafe=o.kind==='canteen',w=cafe?20:38,d=cafe?25:23;
 const n=building(o.name,0,0,w,d,o.floors,'brick',0,d/2+9,0);n.top=o.floors*3.15+1.5;n.pitch=cafe?.03:.16;
 if(cafe){
  for(let j=-6;j<=6;j++)box(j*.65,2.88,d/2+1.5,.65,.18,3.15,j%2?'efe3c8':'397459');
  for(let k of [-1,1]){box(k*4,0,d/2+2.8,.12,2.93,.12,'3c4f48');bench(k*6,d/2+2)}
 }else{
  for(let k of [-1,1]){brickMass(3.9*k,0,13,.8,3.9,.8,'965e4d');colliders.push({x:3.9*k,z:13,w:.8,d:.8})}
  box(0,3.9,13,9,.36,1.9,'e2d4be')
 }
}
function steelGate(o){
 const w=o.width,h=o.height,d=o.depth,p=Math.min(.32,d),leaf=w/2-p-.05;
 activeSpec={...o,width:100,height:100,depth:100};
 for(const side of [-1,1]){
  const x=side*(w-p)/2;
  box(x,0,0,p,h,d,'41515d');box(x,h-.1,0,p+.08,.1,d+.08,'a7b7bd');
  const cx=side*(leaf/2+.025+(o.open?leaf:0));
  for(const y of [.08,h*.43,h-.19])box(cx,y,0,leaf,.085,.13,'495964');
  for(const end of [-1,1])box(cx+end*(leaf/2-.04),.06,0,.08,h-.16,.14,'35424c');
  const n=Math.ceil(leaf/.2);
  for(let j=1;j<n;j++)box(cx+leaf*(j/n-.5),.1,0,.042,h-.23,.055,'899ca7');
  box(cx-side*(leaf/2-.12),h*.48,.09,.065,.23,.06,'c5d0d5');
  if(o.open){const a=o.rotation*Math.PI/180,offset=side*(w/2+leaf/2-p/2);colliders.push({x:o.x+offset*Math.cos(a),z:o.z+offset*Math.sin(a),w:leaf+p+.05,d,angle:a})}
 }
 if(!o.open)colliders.push({x:o.x,z:o.z,w,d,angle:o.rotation*Math.PI/180});
 activeSpec=null
}
function parkedCar(o){
 const paint=o.color||'#3974a4',glass='243e4e';
 shadow(.14,.12,2.34,4.9);
 box(0,.25,0,1.84,.23,4.35,'252d32');box(0,.4,0,1.88,.51,4.44,paint);
 box(0,.9,1.59,1.79,.095,1.18,paint);box(0,.9,-1.83,1.79,.1,.73,paint);
 const base=[[-.88,.91,1.11],[.88,.91,1.11],[.88,.91,-1.59],[-.88,.91,-1.59]],roof=[[-.71,1.48,.48],[.71,1.48,.48],[.71,1.48,-1.09],[-.71,1.48,-1.09]];
 for(let i=0;i<4;i++){let j=(i+1)%4;quad(base[i],base[j],roof[j],roof[i],tone(i===0?'547889':glass));beamBetween(base[i],roof[i],.09,paint)}
 box(0,1.47,-.305,1.48,.085,1.65,paint);
 for(let s of [-1,1]){
  beamBetween([s*.89,.92,-.26],[s*.72,1.48,-.26],.08,'252e35');
  box(s*.99,.98,.77,.21,.12,.23,paint);
  box(s*.65,.68,2.234,.45,.155,.04,'fff3c7');box(s*.65,.69,-2.234,.46,.17,.04,'c63332');
  for(let z of [-1.42,1.42]){
   for(let i=0;i<16;i++){let pt=(j,x,r)=>[s*x,.36+r*Math.cos(j*Math.PI/8),z+r*Math.sin(j*Math.PI/8)];
    quad(pt(i,.76,.34),pt(i+1,.76,.34),pt(i+1,.99,.34),pt(i,.99,.34),tone('191e23'));
    tri(pt(i,.99,.34),pt(i+1,.99,.34),[s*.99,.36,z],tone('23292c'));
    tri(pt(i,1,.21),pt(i+1,1,.21),[s,.36,z],tone(i%2?'acbac1':'63707a'))
   }
  }
 }
 box(0,.51,2.238,.82,.25,.04,'21292e');for(let s of [-1,1])box(0,.5,s*2.266,.46,.12,.025,'ebebdf');
 colliders.push({x:0,z:0,w:1.98,d:4.5})
}
function emitObject(o){
 if(o.kind==='lamp'){
  activeSpec=o;lamp(0,0);cylinder(0,0,0,.19,.13,.36,'35494b',8);activeSpec=null;return
 }
 if(o.kind==='steelGate'){steelGate(o);return}
 if(linear(o)){
  // Use physical dimensions so that brick courses retain their scale when resized.
  const {width:w,depth:d,height:h}=o,angle=o.rotation*Math.PI/180;
  activeSpec={...o,width:100,depth:100,height:100,color:'#965743',material:'brick'};
  for(let i=0;i<w;i+=16){
   const length=Math.min(16,w-i);
   brickMass(i+length/2-w/2,0,0,length,h-.09,d,'965743');
  }
  box(0,h-.09,0,w,.09,d+.09,'c6ae91');
  colliders.push({x:o.x,z:o.z,w,d,angle});
  activeSpec=null;return
 }
 activeSpec=o;windowIndex=0;let cs=colliders.length,ls=land.length,bs=labels.length,rs=roads.length,gs=greenery.length;
 if(o.kind==='car')parkedCar(o);else if(o.kind==='parking')entranceParking(o);else if(o.kind==='mechanical')theatres(o);else if(o.kind==='canteen'||o.kind==='hostel')markedBuilding(o);else if(o.kind==='guard'){let n=building(o.name,0,0,15,12,o.floors,'brick',0,12,0);n.top=4.7}
 else if(o.kind==='csit')csitBlock(o);else if(o.kind==='arc')theatres(o);else if(o.kind==='library')campusLibrary(o);else if(o.kind==='garden'&&gardenSize[o.id])markedGarden(o);else if(o.kind==='gate')gateReference(0,0);else if(o.kind==='tall')tallReference(0,0);else if(o.kind==='admin')administrationReference(0,0);else if(o.kind==='garden')gardenReference(0,0);else if(o.kind==='one')buildingOne(0,0);else if(o.kind==='two')buildingTwo(0,0);else if(o.kind==='three')buildingThree(0,0);else if(o.kind==='four')buildingFour(0,0);else if(o.kind==='photo')photoBuilding(o);else if(o.kind==='generic'){let n=building(o.name,0,0,23,15,o.floors,'brick',0,26,0);n.top=o.floors*3.15+1.5;n.pitch=.09}else if(o.kind==='tree')tree(0,0,1,0);else if(o.kind==='road')path(0,0,8,28,'road');
 let angle=o.rotation*Math.PI/180;
 for(let j=cs;j<colliders.length;j++){let q=colliders[j],p=transformPoint([q.x,0,q.z]);q.x=p[0];q.z=p[2];q.w*=o.width/100;q.d*=o.depth/100;q.angle=(q.angle||0)+angle}
 for(let j=ls;j<land.length;j++){let q=land[j],p=transformPoint([q.x,0,q.z]),t=transformPoint([q.tx,0,q.tz]);q.name=o.name;q.id=o.id;q.x=p[0];q.z=p[2];q.tx=limit(t[0],west,175,0);q.tz=limit(t[2],-175,195,0);q.w*=o.width/100;q.d*=o.depth/100;q.angle=angle;q.top=(q.top||10)*o.height/100;q.grid=o.kind==='parking'?'West':gridSpan(q.x,q.z,q.w,q.d);q.yaw+=angle}
 for(let j=bs;j<labels.length;j++){let q=labels[j],p=transformPoint([q.x,q.y,q.z]);q.x=p[0];q.y=p[1];q.z=p[2];q.text=o.name;q.id=o.id}
 for(let j=rs;j<roads.length;j++){let q=roads[j],p=transformPoint([q.x,0,q.z]);q.x=p[0];q.z=p[2];q.w*=o.width/100;q.d*=o.depth/100;q.angle=angle}
 for(let j=gs;j<greenery.length;j++){let q=greenery[j],p=transformPoint([q[0],0,q[1]]);q[0]=p[0];q[1]=p[2];q[2]*=o.width/100}
 activeSpec=null;
}

// Purple paths on the marked map. The 50 metre scale spans 148 pixels.
const mapToWorld=([x,z])=>[(x-757)*50/148,(z-835)*50/148];
const campusRoutes=[{"name":"Main driveway","width":6.6,"points":[[270,565],[305,610],[337,662],[370,707],[427,789],[488,875],[495,894],[540,918],[596,941],[641,960],[722,980],[789,1011]],"main":true},{"name":"Library loop","width":4.2,"points":[[337,662],[362,646],[386,629],[403,625],[422,628],[428,622],[434,597],[446,585],[465,584],[493,596],[516,611],[532,632],[545,657],[566,683],[588,716],[597,719],[606,711],[624,711],[636,715],[647,711],[656,702],[678,694],[696,694],[704,718],[720,739],[727,762],[739,786],[758,808],[778,830],[798,854]],"main":false},{"name":"Garden lane","width":4,"points":[[727,762],[718,770],[700,812],[684,845],[663,890],[645,935],[641,960]],"main":false},{"name":"Garden link","width":3.6,"points":[[684,845],[712,845],[736,849],[763,855],[798,854]],"main":false},{"name":"Lecture bend","width":4.6,"points":[[798,854],[812,842],[839,830],[860,822],[883,821],[905,831],[942,851]],"main":false},{"name":"Lecture approach","width":5,"points":[[942,851],[919,880],[893,922],[870,955],[856,977],[854,997]],"main":false},{"name":"CS-IT loop","width":5.2,"points":[[942,851],[1006,881],[1053,910],[1110,946],[1113,958],[1102,1026],[1099,1041],[1088,1051],[1071,1051],[1021,1039],[970,1031],[918,1016],[878,1007],[854,997]],"main":false},{"name":"Roundabout","width":5.8,"points":[[789,1011],[796,998],[810,984],[824,980],[843,984],[854,997],[854,1011],[846,1027],[834,1039],[817,1042],[800,1036],[789,1025],[789,1011]],"main":false},{"name":"CS-IT extension","width":5.2,"points":[[1110,946],[1141,962],[1170,974],[1205,995],[1243,1018]]},{"name":"Sanchi Street","width":6,"points":[[442,400],[499,431],[591,481],[682,531],[760,582],[810,616],[824,621],[843,622],[890,645],[930,671],[975,692],[1013,712],[991,750],[969,795],[942,851]]}];
function roadDisc(x,z,r,col,y){for(let i=0;i<20;i++){let a=i*Math.PI/10,b=(i+1)*Math.PI/10;tri([x,y,z],[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],tone(col))}}
function roadStrip(a,b,w,col,y,record=false,type='road'){
 let [x,z]=a,[ex,ez]=b,dx=ex-x,dz=ez-z,len=Math.hypot(dx,dz);if(len<.001)return;
 let nx=-dz/len*w/2,nz=dx/len*w/2;
 quad([x+nx,y,z+nz],[ex+nx,y,ez+nz],[ex-nx,y,ez-nz],[x-nx,y,z-nz],tone(col));
 if(record)roads.push({x:(x+ex)/2,z:(z+ez)/2,w:len+.55,d:w,angle:Math.atan2(dz,dx),type});
}
function traceRoute(route,layer){
 const pts=route.points.map(mapToWorld),w=route.width+(layer==='edge'?1.25:0),y=layer==='edge'?.029:.051,col=layer==='edge'?'bab6a2':'727a79';
 for(let i=1;i<pts.length;i++)roadStrip(pts[i-1],pts[i],w,col,y,layer==='surface');
 for(let p of pts)roadDisc(p[0],p[1],w/2,col,y);
}
function mappedRoads(){
 const all=campusRoutes;
 for(let layer of ['edge','surface'])for(let r of all)traceRoute(r,layer);
 // Broken centreline only on the wide entrance driveway.
 let pts=campusRoutes[0].points.map(mapToWorld);for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);for(let j=3;j<len-3;j+=8){let k=Math.min(j+3,len-1);roadStrip([a[0]+dx*j/len,a[1]+dz*j/len],[a[0]+dx*k/len,a[1]+dz*k/len],.12,'eee8c5',.069)}}
}
function avenue(){
 if(legacyMode)return;
 const pts=campusRoutes[0].points.map(mapToWorld);
 let carry=6;
 for(let j=1;j<pts.length;j++){
  let [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,len=Math.hypot(dx,dz);
  for(;carry<len;carry+=15){
   for(let side of [-1,1]){
    let px=x+(dx*carry-dz*side*4.54)/len,pz=z+(dz*carry+dx*side*4.54)/len;
    if(roads.some(r=>inside(r,px,pz,.6))||land.some(r=>r.desc!=='gate'&&inside(r,px,pz,.5)))continue;
    cylinder(px,.02,pz,.13,.088,.46,'344242',8);
    cylinder(px,.45,pz,.063,.048,3.8,'364549',8);
    let head=[px+dz*side*.91/len,4.71,pz-dx*side*.91/len];
    beamBetween([px,4.18,pz],head,.086,'374548');
    ellipsoid(...head,.28,.085,.23,'30383a',8,4);
    ellipsoid(head[0],4.65,head[2],.215,.046,.18,'fff1bd',8,4);
    if(!soft)for(let k=1;k<8;k++){
     let a=px+dx*k/len,b=pz+dz*k/len;
     if(!roads.some(r=>inside(r,a,b,.32)))bush(a,b,.67+.14*Math.sin(k),k%3?'587637':'6b883f');
    }
   }
  }
  carry-=len;
 }
}

function mappedPlanting(){avenue();
 for(let r of campusRoutes.filter(r=>r.main||r.name==='CS-IT loop'||r.name==='Library loop')){
  let pts=r.points.map(mapToWorld);
  for(let i=1;i<pts.length;i++){let [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,len=Math.hypot(dx,dz);for(let d=8;d<len-5;d+=12){for(let side of [-1,1]){let qx=x+dx*d/len-dz/len*(r.width/2+3)*side,qz=z+dz*d/len+dx/len*(r.width/2+3)*side;
    if(qx<-175||qx>175||qz<-175||qz>175||roads.some(o=>inside(o,qx,qz,1.5))||land.some(o=>inside(o,qx,qz,2))||greenery.some(p=>Math.hypot(p[0]-qx,p[1]-qz)<6))continue;
    tree(qx,qz,.86+rnd()*.3);}}}
 }
}

function roundaboutSign(){
 const [x,z]=mapToWorld([822,1011]),angle=107*Math.PI/180,R=5.55;
 activeSpec={x,z,rotation:107,width:100,height:100,depth:100,kind:'sign'};
 cylinder(0,0,0,R,R,.29,'95533d',64);
 cylinder(0,.29,0,R+.035,R+.035,.055,'b67855',64);
 cylinder(0,.345,0,R-.23,R-.23,.035,'77a44c',64);
 for(let row=0;row<3;row++)for(let i=0;i<70;i++){
  let a=(i+(row%2)*.5)*Math.PI/35,b=a+.087;
  const p=(t,y)=>[R*Math.sin(t),y,R*Math.cos(t)];
  let y=.012+row*.093;
  quad(p(a,y),p(b,y),p(b,y+.083),p(a,y+.083),tone(['ab6047','a05b42','b66d50'][(i+row)%3],.9+.1*Math.cos(a)))
 }
 for(let k=0;k<15;k++){let a=.42+k*.16;bush(4.72*Math.cos(a),-4.72*Math.sin(a),.7,k%2?'507733':'608a42')}
 for(let side of [-1,1])tree(side*3.26,-3.18,1.34);
 // Solid freestanding lettering. Extrude the individual strokes and curved bowls.
 const loop=(a,b,c=.5,r=.5)=>Array.from({length:17},(_,i)=>{let t=a+(b-a)*i/16;return [c+r*Math.cos(t),.5+.5*Math.sin(t)]});
 const C=loop(.66,2*Math.PI-.66);
 const glyph={
 I:[[[0,1],[1,1]],[[.5,1],[.5,0]],[[0,0],[1,0]]],
 D:[[[0,0],[0,1],...loop(Math.PI/2,-Math.PI/2,.23,.77),[0,0]]],
 O:[loop(0,2*Math.PI)],N:[[[0,0],[0,1],[1,0],[1,1]]],
 '’':[[[.8,1.03],[.15,.82]]],T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],
 L:[[[0,1],[0,0],[1,0]]],V:[[[0,1],[.5,0],[1,1]]],
 E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.5],[.86,.5]]],
 A:[[[0,0],[.5,1],[1,0]],[[.19,.34],[.81,.34]]],
 K:[[[0,1],[0,0]],[[1,1],[0,.44]],[[.37,.64],[1,0]]],
 G:[loop(.7,Math.PI*1.87),[[.958,.3],[.958,.46],[.58,.46]]],C:[C]};
 const phrase='I DON’T LOVE AKGEC';
 const width=c=>c===' '? .22:c==='’'?.085:c==='I'?.26:.46;
 const advance=c=>width(c)+(c===' '?0:.245);
 let cursor=-[...phrase].reduce((a,c)=>a+advance(c),0)/2+.1225;
 const front=tone('175434'),back=tone('103b26');
 function stroke(a,b){
  let dx=b[0]-a[0],dy=b[1]-a[1],scale=.082/Math.hypot(dx,dy);
  let P=(p,k,d)=>[p[0]-k*dy*scale,p[1]+k*dx*scale,d];
  let q=[P(a,1,.098),P(b,1,.098),P(b,-1,.098),P(a,-1,.098)],v=q.map(p=>[p[0],p[1],-.098]);
  quad(...q,front);quad(...v,back);
  for(let i of [0,2])quad(q[i],q[i+1],v[i+1],v[i],tone('297749',i===0?1:.68))
 }
 function joint([u,v]){
  const p=(a,d)=>[u+.082*Math.cos(a),v+.082*Math.sin(a),d];
  for(let j=0;j<8;j++){let a=j*Math.PI/4,b=a+Math.PI/4;
   tri([u,v,.098],p(a,.098),p(b,.098),front);tri([u,v,-.098],p(a,-.098),p(b,-.098),back);
   quad(p(a,.098),p(b,.098),p(b,-.098),p(a,-.098),tone('24643f',.86+.19*Math.sin(a)))}
 }
 for(const ch of phrase){
  let w=width(ch);
  if(ch!==' '&&ch!=='’')cylinder(cursor+w/2,.38,-.135,.032,.032,1.08,'43884b',8);
  for(const line of glyph[ch]||[]){
   const points=line.map(([u,v])=>[cursor+u*w,1.07+v*.87]);
   points.forEach((p,i)=>{joint(p);if(i)stroke(points[i-1],p)})
  }
  cursor+=advance(ch)
 }
 box(0,1.06,-.16,10.25,.045,.055,'387744');
 activeSpec=null;
 colliders.push({x,z,w:10.55,d:.4,angle});
 const n=addLand('Roundabout sign',x,z,10.6,2,x-10.7*Math.sin(angle),z+10.7*Math.cos(angle),angle,'sign');
 n.pitch=-.04;n.top=2.1;n.angle=angle;n.grid=gridAt(x,z)
}

// Local +Z faces the approach. Both sites sit outside the college along Sanchi Street.
const westPlaces={
 faith:{x:1,z:-121,rotation:120,width:100,height:100,depth:100},
 bazaar:{x:-60,z:-142,rotation:29,width:100,height:100,depth:100}
};
function district(){
 const ivory='e3dfcf',stone='c6bda6',dark='303935',bronze='967039',wood='744c34',glass='466069',white='f5f2e9';
 function put(x,z,w,d){let p=transformPoint([x,0,z]);colliders.push({x:p[0],z:p[2],angle:activeSpec.rotation*Math.PI/180,w,d})}
 function solid(x,z,w,h,d,c){box(x,0,z,w,h,d,c);put(x,z,w,d)}
 function destination(id,name,x,z,w,d,u,v,y,look=0){
  let p=transformPoint([x,0,z]),t=transformPoint([u,0,v]),angle=activeSpec.rotation*Math.PI/180;
  let l=addLand(name,p[0],p[2],w,d,t[0],t[2],angle+look,id);
  Object.assign(l,{angle,id,top:y,grid:'West'});
  labels.push({text:name,id,x:p[0],z:p[2],y});
 }
 function plate(x,y,z,w,h,title,bg,fg){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
  const g=c.getContext('2d');g.fillStyle='#'+bg;g.fillRect(0,0,c.width,c.height);
  g.lineWidth=4;g.strokeStyle='#'+fg;g.strokeRect(9,9,1006,c.height-18);
  g.fillStyle='#'+fg;g.textBaseline='middle';g.textAlign='center';g.font='bold '+Math.floor(c.height*.57)+'px Georgia, serif';g.fillText(title,512,c.height*.53,950);
  photoSurface([[x-w/2,y+h,z],[x+w/2,y+h,z],[x+w/2,y,z],[x-w/2,y,z]],c.toDataURL(),bg)
 }
 activeSpec=westPlaces.faith;const gs=greenery.length;
 destination('faith','Faith Centre',0,-63,33,19,0,6,10);
 // Walled lawns, open entry from street and a paved axial walk.
 flat(-14,-45,70,90,'718847',.004);
 flat(15,3,33,5,'baa98e',.058);
 flat(0,-27,5.7,69,'978e7b',.061);
 for(let k=0;k<49;k++)for(let j=-2;j<=2;j++)flat(j*1.08,6-k*1.32,1.054,1.289,[ivory,'cfcbba','cac4af','dbd4bd'][(k*3+j+4)%4],.073);
 for(let side of [-1,1]){
  let edge=side>0?21:49;solid(side*edge,-45,.36,1.1,90,stone);
  solid(side*(edge+3.2)/2,0,edge-3.2,1.17,.38,stone);
  box(side*(edge+3.2)/2,1.17,0,edge-3.2,.09,.52,ivory);
  solid(side*3.27,0,.73,4.76,.89,'915f48');
  box(side*3.27,4.69,0,1.04,.22,1.16,ivory);
  box(side*3.27,.03,0,1,.44,1.1,dark);
  for(let j=0;j<13;j++)box(side*3.02,.13,-.34-j*.205,.06,2.7,.055,dark);
  for(let h of [.33,1.96,2.55])box(side*3.02,h,-1.56,.1,.075,2.63,bronze);
  for(let j=0;j<10;j++){
   let z=-4-j*5.1;
   box(side*3.17,.04,z,.69,.5,.69,'868779');bush(side*3.17,z,.74,'5c762f');
   if(j%2===0){cylinder(side*4.1,0,z,.065,.055,1.15,dark,7);cylinder(side*4.1,1.12,z,.095,.095,.22,'fff1bf',8);cylinder(side*4.1,1.34,z,.14,.07,.08,dark,8)}
   if(j%3===0){flat(0,z-2.3,34,1.6,stone,.049);for(let m=0;m<3;m++)bush(side*(5.7+m),z,.76,'52692d')}
  }
  for(let j=0;j<9;j++)tree(side*(edge-3+1.6*Math.sin(j)), -6-j*9,1.35+.38*Math.sin(j*2));
  for(let j=0;j<(side>0?3:6);j++){tree(side*(4+j*7.2),-84,1.85-j*.09);bench(side*10,-9-j*10)}
  for(let j=0;j<3;j++)palm(side*14,-13-15*j,.78);
 }
 solid(-14,-90,70,1.12,.4,stone);
 box(0,3.62,0,7,.99,.57,'233e38');box(0,4.59,0,7.8,.16,1.06,ivory);
 plate(0,3.66,.3,6.6,.89,'FAITH CENTRE','233e38','ffeaba');
 // Wide stepped court and the two covered wings.
 const Z=-63;
 for(let j=0;j<3;j++)box(0,.02+j*.033,Z,37-j*1.7,.035,23-j*1.75,j===1?'ada795':ivory);
 for(let side of [-1,1]){
  box(side*11.8,3.38,Z,10.3,.22,6.6,ivory);box(side*11.8,3.61,Z,10.5,.11,6.8,'999d95');
  for(let k of [-1,1])for(let j of [8,12,16]){
   let x=side*j,z=Z+k*2.64;solid(x,z,.38,3.43,.38,'a99078');box(x,.1,z,.61,.34,.61,stone);box(x,3.09,z,.64,.31,.64,white)
  }
  bench(side*13.9,Z);bench(side*10.6,Z);
  for(let j=0;j<10;j++)bush(side*(9.3+j*.77),Z+6.9,.86);
 }
 // Open octagonal hall and sectional roof with clerestory.
 function ring(r,h,R,H,col,n=16){
  const pt=(a,r,y)=>[Math.sin(a)*r,y,Z+Math.cos(a)*r];
  for(let j=0;j<n;j++){let a=(j-.5)*2*Math.PI/n,b=(j+.5)*2*Math.PI/n;
   quad(pt(a,r,h),pt(b,r,h),pt(b,R,H),pt(a,R,H),tone(col,.92+.1*Math.cos(a+.8)));
  }
 }
 for(let i=0;i<8;i++){
  let a=(i+.5)*Math.PI/4,x=7.25*Math.sin(a),z=Z+7.25*Math.cos(a);
  cylinder(x,.11,z,.35,.29,4.26,'ab8e72',12);put(x,z,.64,.64);
  cylinder(x,.12,z,.47,.44,.36,stone);cylinder(x,4,z,.34,.52,.4,ivory);
 }
 for(let k=-5;k<=5;k++)for(let j=-5;j<=5;j++)if(Math.hypot(k,j)<5.9)flat(k*1.21,Z+j*1.21,1.206,1.206,(j+k)%2?'566261':'d5d9d2',.126);
 for(let side of [-1,1]){
  for(let j=0;j<8;j++){
   let z=-5.5-j*6.1;
   box(side*3.12,.06,z,.48,.39,2.46,'496530');
   for(let k=0;k<4;k++)bush(side*3.12,z-.87+k*.58,.6,'67853d');
  }
  for(let j=0;j<4;j++){
   let x=side*(3.9+j*.95);
   box(x,.1,Z+9.6,.68,.38,.74,stone);
   bush(x,Z+9.6,.83,'4d723c');
  }
 }
 solid(0,Z-6.63,6,5.23,.26,'563b32');
 for(let j=-5;j<=5;j++)box(j*.53,.16,Z-6.46,.043,4.22,.07,bronze);
 box(0,.14,Z-6.33,3.46,3.1,.14,'291d18');
 for(let j=-4;j<=4;j++)box(j*.39,.15,Z-6.23,.026,3.08,.044,bronze);
 for(let j=0;j<32;j++){
  const arch=t=>[1.74*Math.cos(t),3.18+1.37*Math.sin(t),Z-6.23];
  const a=j*Math.PI/32,b=(j+1)*Math.PI/32;
  beamBetween(arch(a),arch(b),.1,bronze);tri([0,3.18,Z-6.25],arch(a),arch(b),tone('493329'));
 }
 for(let side of [-1,1]){
  solid(side*5.72,Z-4.26,2.4,4.3,.25,'70493b');
  box(side*5.72,1.1,Z-4.11,1.91,2.2,.08,glass);
  box(side*2.46,.16,Z+6.71,.31,3.74,.32,wood);put(side*2.46,Z+6.71,.32,.32);
  box(side*2.83,.14,Z+8.12,.22,3.22,.23,wood);put(side*2.83,Z+8.12,.23,.23);
 }
 box(0,3.31,Z+7.54,7.7,.22,3,ivory);box(0,3.54,Z+7.54,7.86,.11,3.12,'95998e');
 ring(8.48,4.17,8.48,4.46,ivory);ring(8.48,4.46,2.7,8.32,'9eaaa9');ring(2.7,8.32,2.7,8.99,glass);
 ring(3.29,8.98,.08,10.03,'62797c');cylinder(0,10,Z,.1,.04,.35,bronze);
 for(let j=0;j<16;j++){let a=(j+.5)*Math.PI/8;beamBetween([8.48*Math.sin(a),4.48,Z+8.48*Math.cos(a)],[2.7*Math.sin(a),8.35,Z+2.7*Math.cos(a)],.065,'c6c9c2')}
 // Marble pedestal and the white seated figure. Front silhouette follows the uploaded photograph.
 const mz=Z-.72;
 solid(0,mz,2.65,.28,2.04,'675e58');box(0,.28,mz,2.39,.4,1.82,'aea99f');box(0,.68,mz,2.46,.11,1.88,white);
 const marble='edf1ec';
 ellipsoid(0,1.31,mz,.61,.54,.43,marble,18,9);ellipsoid(0,2.02,mz,.42,.66,.32,marble,16,10);
 ellipsoid(0,2.76,mz,.186,.281,.188,marble,14,9);cylinder(0,2.95,mz,.23,.018,.38,marble,14);
 for(let s of [-1,1]){ellipsoid(s*.44,1.77,mz,.23,.18,.29,marble);beamBetween([s*.29,2.46,mz],[s*.57,2.2,mz],.165,marble);beamBetween([s*.57,2.2,mz],[s*.51,2.68,mz],.14,marble)}
 beamBetween([-.41,1.62,mz+.33],[.64,3.12,mz+.33],.096,marble);
 const art='data:image/jpeg;base64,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';
 if(soft)photoSurface([[-1.58,3.92,mz+.56],[1.58,3.92,mz+.56],[1.58,.76,mz+.56],[-1.58,.76,mz+.56]],art,marble);
 else {
  const pts=[[-2,4.1,mz+.56],[2,4.1,mz+.56],[2,.1,mz+.56],[-2,.1,mz+.56]].map(transformPoint);
  photoFaces.push({points:pts,normal:planeNormal(pts),asset:photoAsset(art),marble:true});
 }
 for(let g of greenery.slice(gs)){let p=transformPoint([g[0],0,g[1]]);g[0]=p[0];g[1]=p[2]}
 activeSpec=westPlaces.bazaar;
 destination('shops','Sanchi Street Shops',0,0,72,10,-20,16,11,.64);
 const shops=['CHAI CORNER','BOOKS & PRINT','CAMPUS CAFÉ','STATIONERY','FRESH JUICE','DAILY NEEDS','BAKERY','PHARMACY','SNACKS','COFFEE HOUSE','GROCERIES','COPY CENTRE'];
 const palette=['774330','304c49','8b5930','3e5268','596331','5d3744'];
 flat(0,10,73,14,'beb3a1',.043);
 solid(0,-1,72,3.53,8.1,'8d5946');
 for(let j=0;j<12;j++){
  let x=-33+6*j,c=palette[j%6];
  box(x,.08,3.09,5.53,2.85,.13,glass);
  for(let k=-2;k<=2;k++)box(x+k*1.12,.07,3.19,.063,2.87,.09,dark);
  box(x,.05,3.23,1.16,2.42,.09,'243435');box(x+.37,1,3.305,.038,.55,.07,stone);
  box(x,2.66,4.26,5.87,.81,.23,c);plate(x,2.7,4.395,5.62,.72,shops[j],c,'fff3cf');
  for(let k=0;k<12;k++){let u=x-2.68+k*.487;quad([u,2.69,4.44],[u+.49,2.69,4.44],[u+.49,2.37,5.61],[u,2.37,5.61],tone(k%2?ivory:c));box(u+.245,2.23,5.6,.49,.15,.05,k%2?ivory:c)}
  solid(x-2.87,4.05,.25,3.6,.5,ivory);
  for(let floor=0;floor<2;floor++){
   let y=3.54+floor*3.25;
   box(x,y,.27,6,.18,10.67,ivory);box(x,y,-4.81,6,3.25,.29,'b07658');
   box(x-2.9,y,-.7,.2,3.25,8.3,'ad7355');
   box(x,y+2.66,3.27,6,.59,.22,stone);
   box(x-1.92,y+.18,3.26,1.87,2.49,.22,'ac7357');
   box(x+1.65,y+.18,3.26,2.65,2.49,.22,'ad7356');
   windowFrontRaw(x+1.57,y+1.08,3.42,1.87,1.32,ivory,glass);
   box(x-1.83,y+.22,3.41,1.08,2.28,.13,wood);
   box(x+1.4,y+.22,-2,1.65,.44,3.1,'e1d9c8');box(x+1.4,y+.67,-3,.96,.11,.52,white);
   for(let r=0;r<4;r++)box(x,y+.37+r*.23,5.33,6,.054,.07,dark);
   for(let r=-2;r<=2;r++)box(x+r*1.36,y+.18,5.33,.045,.92,.055,dark);
   box(x-2.87,y,5.23,.23,3.25,.24,ivory);
  }
 }
 box(35.9,3.54,-.65,.2,6.5,8.7,'ad7356');box(0,10,.24,72.6,.32,11.1,ivory);
 box(0,10.3,5.37,72,.52,.19,stone);
 for(let j=-2;j<=2;j++){cylinder(j*13,10.32,-2,.89,.89,1.46,'3e4546');cylinder(j*13,11.78,-2,.94,.7,.14,'303d41')}
 activeSpec=null;
}

function generateScene(){
 V.length=C.length=faces.length=colliders.length=land.length=labels.length=roads.length=greenery.length=photoFaces.length=0;seed=573;
 flat(0,0,900,900,'87a163',-.05);
 flat(0,0,360,360,'89a35e',-.035);
 for(let i=0;i<700;i++){let x=-179+rnd()*358,z=-179+rnd()*358;flat(x,z,1+rnd()*3,.6+rnd()*2,i%2?'87a15f':'8ea664',-.02)}
 if(legacyMode){
 // Two-way divided carriageway on the central grid boundary, from the main entrance.
 const roadZ=62,roadD=266,roadW=11;
 box(0,0,roadZ,roadW,.075,roadD,'646a69');roads.push({x:0,z:roadZ,w:roadW,d:roadD,type:'road'});
 for(let side of [-1,1]){
   box(side*5.72,.025,roadZ,.28,.14,roadD,'c0b8a5');sidewalk(side*6.82,roadZ,1.85,roadD);
   flat(side*5.02,roadZ,.14,roadD,'e9e6d0',.082);
   for(let z=-64;z<193;z+=10)flat(side*.17,z,.11,5.5,'e5d6a0',.082);
 }
 // Pedestrian crossings and access walks that branch from the main road.
 for(let z of [-13,57,78])for(let x=-4.5;x<=4.5;x+=1.5)flat(x,z,.7,2.4,'e0dfcc',.085);
 sidewalk(-18.5,-30,23,2.3);sidewalk(18.5,-13,24,3.0);
 sidewalk(-18.5,57,23,3.0);sidewalk(-30,53.5,3.0,10);
 sidewalk(0,-72,12,5.0);
 }else mappedRoads();
 for(let spec of layout)emitObject(spec);
 if(legacyMode){
 // Planting along both sidewalks. Skip every occupied footprint.
 for(let side of [-1,1])for(let z=-65;z<=189;z+=12.2){
   let x=side*9.0;
   if(land.some(a=>Math.abs(x-a.x)<a.w/2+1.3&&Math.abs(z-a.z)<a.d/2+2.2))continue;
   if([-13,57,78].some(v=>Math.abs(v-z)<4))continue;
   tree(x,z,.90+rnd()*.30,0);if(Math.round((z+65)/12.2)%2===0)lamp(side*7.9,z+3.1);
 }
 }else {district();mappedPlanting();roundaboutSign()}
 // Border planting outside the grounds, not additional campus buildings.

 land.sort((a,b)=>a.desc==='gate'?-1:b.desc==='gate'?1:0);
}
generateScene();
let program,uniforms,count=0,buffers={};
if(!soft){
const vert=`attribute vec3 p,c; uniform mat4 vp; uniform vec3 eye; uniform bool baking; varying vec3 color,P;
void main(){
 P=p; color=c;
 if(c.r>4.)gl_Position=vec4(p.xy,1.,1.);else if(baking) gl_Position=vec4((p.x+.78*p.y+32.)/256.,(p.z-.48*p.y)/256.,.8-p.y/60.,1.);
 else gl_Position=vp*vec4(p,1.);
}`;
const frag=`precision highp float;
varying vec3 color,P;uniform vec3 fog,tint,eye;uniform float time;uniform float darkness;uniform sampler2D shadeMap;uniform bool baking,actor;
float hash(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 skyColor(vec3 d){
 float h=max(0.,d.y),sun=max(0.,dot(d,normalize(vec3(-.78,1.,.48))));
 vec3 base=mix(vec3(1.,.93,.81),vec3(.19,.52,.84),pow(min(1.,h*1.45),.55));
 if(darkness<.9)base=mix(vec3(1.,.63,.42),vec3(.14,.14,.33),pow(min(1.,h*1.6),.48));
 vec2 q=d.xz/(h+.15)*1.34+time*vec2(.011,.004);
 q+=.33*vec2(noise(q*1.7),noise(q*2.2+11.));
 
 float cloud=noise(q)*.55+noise(q*2.7)*.26+noise(q*6.)*.13+noise(q*15.)*.06;
 float mask=smoothstep(.405,.59,cloud+.046*noise(q*32.))*smoothstep(.005,.155,h);
 vec3 vapour=mix(vec3(.66,.73,.82),vec3(1.,.995,.98),smoothstep(.38,.69,cloud+.11*noise(q*5.+.3)));
 base=mix(base,vapour*darkness,mask*.97);
 return base+vec3(1.,.83,.56)*(.34*pow(sun,12.)+.65*pow(sun,360.));
}
float shadowAt(vec2 uv){return smoothstep(.24,.55,texture2D(shadeMap,uv).r*60.-P.y);}
void main(){
 if(baking){gl_FragColor=vec4(vec3(P.y/60.),1.);return;}
 if(color.r>4.){gl_FragColor=vec4(skyColor(normalize(vec3(P.x, .2+.32*P.y,1.))),1.);return;} vec3 dir=normalize(P-eye);float dist=length(P-eye);
 if(P.y>295.||max(abs(P.x),abs(P.z))>348.&&P.y>0.){gl_FragColor=vec4(skyColor(dir),1.);return;}
 vec3 c=color;
 float detail=1.-smoothstep(14.,65.,dist);
 if(!actor){
 if(P.y<.13){
 float grain=hash(floor(P.xz*84.))-.5;
 if(c.g>c.b+.09&&c.g>c.r+.045){
 float g=noise(P.xz*.48)*.55+noise(P.xz*3.)*.28+noise(P.xz*19.)*.17;
 c*=vec3(.82,.90,.84)*(.69+.49*g+.14*grain*detail);
 }else if(c.b>.32&&c.r<.55){
 c*=.77+.13*noise(P.xz*.7)+.21*grain*detail;
 }
 }else if(c.g>c.r*1.08&&c.g>c.b*1.15){
 c*=.78+.34*noise((P.xz+P.y*.45)*4.)+.24*noise((P.xy+P.z)*20.);
 }else if(c.r>c.g*1.29&&c.r>.26&&detail>0.){
 vec2 u=vec2((P.x+P.z)*3.3,P.y*9.);
 u.x+=mod(floor(u.y),2.)*.5;
 vec2 f=abs(fract(u)-.5);
 c*=1.+detail*(.18*(hash(floor(u))-.5)+.12*smoothstep(.43,.5,max(f.x,f.y))+.06*(hash(floor(u*20.))-.5));
 }else if(c.b>c.r+.065&&c.b>.23&&P.y>1.){
 c=mix(c,vec3(.61,.78,.88),.12+.24*max(0.,dir.y));
 if(darkness<.9&&hash(floor(vec2((P.x+P.z)*.45,P.y*.32)))>.63)c=vec3(1.24,1.04,.65);
 }
 }
 vec2 uv=vec2(P.x+.78*P.y+32.,P.z-.48*P.y)/512.+.5;
 vec2 s=vec2(.00023,0.);
 float sh=(shadowAt(uv+s)+shadowAt(uv-s)+shadowAt(uv+s.yx)+shadowAt(uv-s.yx))*.25;
 c*=mix(vec3(1.045,1.01,.975),vec3(.57,.67,.79),sh)*tint*darkness;
 c=mix(vec3(dot(c,vec3(.24,.69,.07))),c,.88);
 if(!actor&&P.y>.15)c*=1.+.044*(noise(P.xz*6.+P.y*12.)-.5)*detail;
 float haze=smoothstep(6.,205.,dist)*.71;
 if(eye.y>50.)haze=0.;
 gl_FragColor=vec4(mix(c,fog,haze),1.);
}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
for(let [attr,arr] of [['p',V],['c',C]]){let buf=gl.createBuffer();buffers[attr]=buf;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);let loc=gl.getAttribLocation(program,attr);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
uniforms=Object.fromEntries(['vp','eye','fog','tint','darkness','time','baking','actor','shadeMap'].map(k=>[k,gl.getUniformLocation(program,k)]));
count=V.length/3;V.length=0;C.length=0;
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
}
const peopleBuffers=gl?[gl.createBuffer(),gl.createBuffer()]:[];
const bakeTarget=gl&&gl.createFramebuffer(),texture=gl&&gl.createTexture(),depthBuffer=gl&&gl.createRenderbuffer();
function bake(){
 if(soft)return;
 const n=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 gl.useProgram(program);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.bindFramebuffer(gl.FRAMEBUFFER,bakeTarget);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer);
 gl.viewport(0,0,n,n);gl.uniform1i(uniforms.baking,1);gl.uniform1i(uniforms.shadeMap,0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
 for(let k of ['p','c']){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[k]);let l=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}
 gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,count);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
 gl.uniform1i(uniforms.baking,0);gl.uniform1i(uniforms.shadeMap,1);
}
bake();

let photosDisabled=false,photoProgram=null,photoUniforms=null,photoBuffer=null;
function readyPhotoProgram(){
 if(photoProgram||soft)return;const create=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 let vs='attribute vec3 p;attribute vec2 uv;uniform mat4 vp;uniform vec3 eye;varying vec2 tex;varying float dist;void main(){gl_Position=vp*vec4(p,1.);tex=uv;dist=length(p-eye);}';
 let fs='precision highp float;uniform vec3 eye;varying vec2 tex;varying float dist;uniform sampler2D img;uniform bool marble;uniform vec3 fog;uniform vec3 tint;uniform float dark;void main(){vec3 c=texture2D(img,tex).rgb;if(!marble)c*=tint*dark;if(marble){vec2 a=tex*250.;if((a.y<82.&&a.x<111.)||(a.y<67.&&a.x>138.&&a.x<153.)||(a.y<68.&&a.x>164.)||(a.y>156.&&a.y<177.&&a.x<81.&&a.x>76.&&c.r<.75)||a.y<49.||a.y>209.||a.x<71.||a.x>171.||min(c.g,c.b)<.61||a.y>162.&&abs(a.x-122.)>45.||a.y<60.&&abs(a.x-125.)>9.)discard;c=mix(c,vec3(1.),.13);}float f=eye.y>50.?0.:.65*smoothstep(8.,260.,dist);gl_FragColor=vec4(mix(c,fog,f),1.);}';
 photoProgram=gl.createProgram();gl.attachShader(photoProgram,create(gl.VERTEX_SHADER,vs));gl.attachShader(photoProgram,create(gl.FRAGMENT_SHADER,fs));gl.linkProgram(photoProgram);if(!gl.getProgramParameter(photoProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(photoProgram));
 photoUniforms=Object.fromEntries(['vp','eye','fog','tint','dark','img','marble'].map(n=>[n,gl.getUniformLocation(photoProgram,n)]));photoBuffer=gl.createBuffer();
}
function drawPhotoGL(m,eye,fog,tint,dark){if(!photoFaces.length)return;readyPhotoProgram();gl.useProgram(photoProgram);gl.uniformMatrix4fv(photoUniforms.vp,false,m);gl.uniform3fv(photoUniforms.eye,eye);gl.uniform3fv(photoUniforms.fog,fog);gl.uniform3fv(photoUniforms.tint,tint);gl.uniform1f(photoUniforms.dark,dark);gl.uniform1i(photoUniforms.img,0);
 gl.activeTexture(gl.TEXTURE0);gl.bindBuffer(gl.ARRAY_BUFFER,photoBuffer);let p=gl.getAttribLocation(photoProgram,'p'),uv=gl.getAttribLocation(photoProgram,'uv');gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-1);
 for(let f of photoFaces){let a=f.asset;if(!a.ready||!frontFacing(f.points,f.normal,eye))continue;if(!a.texture){a.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,a.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a.img)}else gl.bindTexture(gl.TEXTURE_2D,a.texture);gl.uniform1i(photoUniforms.marble,f.marble?1:0);let coords=[[0,0],[1,0],[1,1],[0,1]],arr=[];for(let j of [0,1,2,0,2,3])arr.push(...f.points[j],...coords[j]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6)}
 gl.disable(gl.POLYGON_OFFSET_FILL);
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));let entrance=land.find(o=>o.desc==='gate'),pos={x:entrance?.tx??0,z:entrance?.tz??125},yaw=entrance?.yaw??0,pitch=0,jumpY=0,jumpV=0,overview=true,playing=false,night=false,mapAngle=.22,overviewZoom=.87,keys={},drag=false,prevX=0,prevY=0,frameTime=0,lastMap=0,lastLoc='',toastTimer,visited=new Set();
const eyeHeight=1.92;let camera=[pos.x,eyeHeight,pos.z];
function perspective(fov,aspect,n,f){let q=1/Math.tan(fov/2);return new Float32Array([q/aspect,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
function view(eye,y,p){let cy=Math.cos(y),sy=Math.sin(y),cp=Math.cos(p),sp=Math.sin(p),r=[cy,0,sy],u=[-sy*sp,cp,cy*sp],b=[-sy*cp,-sp,cy*cp],dot=a=>a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2];return new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,-dot(r),-dot(u),-dot(b),1])}
function mul(a,b){let o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=a[k*4+j]*b[i*4+k];return o}
function project(x,y,z,m){let p=[x,y,z,1],o=[0,0,0,0];for(let i=0;i<4;i++)for(let k=0;k<4;k++)o[i]+=m[k*4+i]*p[k];return o}
function resize(){let ratio=soft?Math.min(1,680/innerHeight,1050/innerWidth):Math.min(devicePixelRatio||1,1.2,1400/innerWidth,900/innerHeight),w=Math.max(1,Math.floor(innerWidth*ratio)),h=Math.max(1,Math.floor(innerHeight*ratio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;if(!soft)gl.viewport(0,0,w,h)}}
function inside(o,x,z,pad=0){let a=-(o.angle||0),dx=x-o.x,dz=z-o.z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(u)<o.w/2+pad&&Math.abs(v)<o.d/2+pad}
function blocked(x,z){if(x<west-3||x>179||z<-179||z>195)return true;return colliders.some(o=>inside(o,x,z,.39))}
let heading=yaw,stride=0,walking=0,students=[],armLength=4.1;
function populate(){
 students=[];
 function add(x,z,a,len,i){
  let dx=Math.sin(a),dz=-Math.cos(a);
  for(let s=0;s<=len;s+=.5)if(blocked(x+dx*s,z+dz*s))return;
  students.push({x,z,a,len,dx,dz,i,phase:len*(i*.618%1)});
 }
 const gate=land.find(l=>l.desc==='gate');
 if(!legacyMode){
 for(let i=0;i<5;i++){
  const a=29*Math.PI/180,x=-32+i*13,z=i%2?8:10;
  add(-60+x*Math.cos(a)-z*Math.sin(a),-142+x*Math.sin(a)+z*Math.cos(a),a+Math.PI/2,10,i+31)
 }
 add(-156.1,-76.9,2.56,11,8);
 add(-151.85,-77.5,2.56,12,13);
 add(-149.5,-68.75,2.56,8,15);
}
if(gate)for(let i=0;i<4;i++){
  let a=gate.yaw,k=[-1.5,1.35,2.1,-2][i],s=[2.7,4,5,8][i];
  add(gate.tx+Math.sin(a)*s+Math.cos(a)*k,gate.tz-Math.cos(a)*s+Math.sin(a)*k,a,4,i+1)
 }
 for(let [i,r] of roads.entries()){
  if(r.w<6)continue;
  let a=(r.angle||0)+Math.PI/2,dx=Math.sin(a),dz=-Math.cos(a);
  for(let j=0;j<Math.ceil(r.w/22);j++){
   let len=Math.min(18,r.w-2-j*22);if(len<3)continue;
   let k=(i%2?1:-1)*r.d*.32,s=1-r.w/2+j*22;
   add(r.x+s*dx-k*dz,r.z+s*dz+k*dx,a,len,5+i+j);
  }
 }
}
populate();
// Reuse local-space student poses across routes. Only the player needs continuous animation.
const poses=new Map();
function student(x,z,a,i,phase,motion,lift,far){
 if(!i||soft)return makeStudent(x,z,a,i,phase,motion,lift,far);
 const frame=Math.round(phase*16/Math.PI)%32,variant=i%7+1,key=variant+'-'+frame+'-'+far;
 if(!poses.has(key)){
  const n=V.length;
  makeStudent(0,0,0,variant,frame*Math.PI/16,motion,0,far);
  poses.set(key,[new Float32Array(V.splice(n)),new Float32Array(C.splice(n))]);
  if(poses.size>72)poses.delete(poses.keys().next().value);
 }
 const [verts,colors]=poses.get(key),cs=Math.cos(a),sn=Math.sin(a);
 for(let j=0;j<verts.length;j+=3){
  V.push(x+verts[j]*cs-verts[j+2]*sn,verts[j+1],z+verts[j]*sn+verts[j+2]*cs);
  C.push(colors[j],colors[j+1],colors[j+2]);
 }
}
function limb(start,end,diameter,col){
 const [dx,dy,dz]=end.map((v,i)=>v-start[i]),length=Math.hypot(dx,dy,dz);
 let normal=[0,dz,-dy],l=Math.hypot(dy,dz);
 if(l<.00001)return beamBetween(start,end,diameter,col);
 normal=normal.map(q=>q/l);
 const second=[-l/length,dx*dy/l/length,dx*dz/l/length];
 function at(p,ang,r){return p.map((v,i)=>v+r*(normal[i]*Math.sin(ang)+second[i]*Math.cos(ang)))}
 for(let i=0;i<10;i++){
  let a=i*Math.PI/5,b=(i+1)*Math.PI/5;
  quad(at(start,a,diameter*.63),at(start,b,diameter*.63),at(end,b,diameter*.47),at(end,a,diameter*.47),tone(col,.89+.17*Math.cos(a-.28)));
 }
}
function makeStudent(x,z,a,i,phase,motion,lift,far){
 const segment=far?beamBetween:limb;
 const size=i?92+(i*13)%14:101;
 activeSpec={x,z,rotation:a*180/Math.PI,width:size*.86,height:size,depth:size*.91};
 const shirt=['e9e6db','668ba8','d6a269','294555','dce3ec','994d43','738777'][i%7],bag=['163559','653d29','24363b','ac6533','303446'][i%5],skin=['b77851','995d40','ce9267','ad6847'][i%4],jeans=i%2?'253041':'293b53',hair='211915',shoes='f3eee3';
 const step=Math.sin(phase)*motion,base=.075+lift,b=base+.035*step*step;
 const round=(x,y,z,w,h,d,col)=>ellipsoid(x,y,z,w,h,d,col,far?5:10,far?3:6);
 if(!far){let o=activeSpec;activeSpec={...o,rotation:0};flatShade(.015,.04,.34,.22,'485047');flatShade(.53,-.32,.73,.205,'484c49');activeSpec=o}
 function flatShade(xx,zz,w,d,col){for(let j=0;j<14;j++){let point=t=>[xx+w*Math.cos(t)*.86+d*Math.sin(t)*.5,.079,zz-w*Math.cos(t)*.5+d*Math.sin(t)*.86];tri([xx,.079,zz],point(j*.449),point((j+1)*.449),tone(col))}}
 for(let side of [-1,1]){
  let s=step*side,k=side*.108,ankle=[k,base+.11+.105*Math.max(0,side*Math.cos(phase))*motion,.32*s],knee=[k,b+.5,.12*s-.09*motion];
  segment([k,b+.91,0],knee,.155,jeans);segment(knee,ankle,.128,jeans);
  if(!far)round(...knee,.085,.09,.085,jeans);
  round(k,ankle[1]-.025,ankle[2]-.056,.084,.073,.155,'19202c');
  box(k,ankle[1]-.104,ankle[2]-.056,.154,.043,.277,shoes);
  let elbow=[side*.275,b+1.09,-s*.14+.04],hand=[side*.267,b+.79+Math.abs(s)*.055,-s*.25-.07];
  segment([side*.187,b+1.37,0],elbow,.124,shirt);
  if(!far)round(...elbow,.058,.063,.059,skin);round(side*.204,b+1.338,0,.103,.12,.117,shirt);
  segment(elbow,hand,.086,skin);round(...hand,.052,.078,.05,skin);
 }
 round(0,b+.91,0,.21,.14,.139,jeans);
 cylinder(0,b+.926,0,.211,.246,.47,shirt,far?6:12);
 round(0,b+1.378,0,.245,.086,.218,shirt);
 cylinder(0,b+1.398,0,.078,.073,.147,skin,8);
 round(0,b+1.612,-.016,.127,.165,.132,skin);
 round(0,b+1.684,.012,.145,.131,.147,hair);
 round(0,b+1.62,.076,.137,.12,.103,hair);
 if(!far)for(let j=-5;j<=5;j++)round(j*.022,b+1.687+.015*Math.cos(j*9),.126-.004*j*j,.042,.085,.046,j%2?'241f1b':'2e241d');
 if(i%3===2)round(0,b+1.53,.186,.084,.192,.079,hair);
 if(!far){
 for(let j=-2;j<=2;j++)round(j*.05,b+1.767-.014*Math.abs(j),-.056,.07,.053,.084,j%2?'291e19':hair);
 for(let side of [-1,1]){
 round(side*.135,b+1.623,-.014,.022,.043,.033,skin);
 round(side*.055,b+1.632,-.134,.015,.011,.01,hair);
 beamBetween([side*.16,b+1.08,-.16],[side*.155,b+1.444,-.14],.052,bag);
 beamBetween([side*.155,b+1.444,-.14],[side*.15,b+1.42,.234],.055,bag);
 }
 round(0,b+1.59,-.156,.021,.033,.023,skin);
 box(0,b+1.54,-.13,.05,.009,.009,'713b30');
 }
 // Curved backpack, zipped outer pouch, grab handle and reflective trim.
 box(0,b+.968,.253,.354,.376,.196,bag);
 round(0,b+1.333,.254,.18,.095,.101,bag);
 if(!far){
  for(let s of [-1,1]){cylinder(s*.165,b+.974,.25,.068,.055,.346,bag,8);box(s*.058,b+1.402,.252,.018,.06,.022,hair)}
  box(0,b+1.454,.252,.13,.018,.022,hair);
  box(0,b+1,.379,.31,.186,.084,bag,1.28);
  box(0,b+1.155,.424,.304,.012,.008,'d2c4aa');
  box(.111,b+1.107,.431,.013,.05,.009,'c6904f');
  box(0,b+1.257,.355,.079,.057,.012,'c88745');
  box(0,b+1.274,.364,.04,.012,.005,'fff3ca');
 }
 activeSpec=null;
}
function drawPeople(t,drawCrowdFace){
 if(overview&&soft)return;
 const start=faces.length;
 if(!soft){
 // Sky enclosure only in street view.
 if(!overview)box(0,-8,0,720,310,720,'ffffff');
 }
 if(overview){quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[5,5,5])}else{
 student(pos.x,pos.z,heading,0,stride,walking,jumpY,false);
 for(let p of students){
  let u=(t*.001*(1.02+.09*(p.i%5))+p.phase)%(2*p.len),v=Math.min(u,2*p.len-u);
  let x=p.x+v*p.dx,z=p.z+v*p.dz,d=Math.hypot(x-pos.x,z-pos.z);
  if(d<(soft?18:52)&&d>.69&&(x-camera[0])*Math.sin(yaw)-(z-camera[2])*Math.cos(yaw)>0.2)
   student(x,z,p.a+Math.PI*(clamp((u-p.len+.38)/.76,0,1)+clamp((u-2*p.len+.38)/.76,0,1)+clamp((u+.38)/.76,0,1)-1),p.i,7.4*u,.87,0,d>13||soft);
 }
 }
 if(soft){for(let f of faces.splice(start))drawCrowdFace(f);return}
 gl.uniform1i(uniforms.actor,1);
 for(let [j,k] of ['p','c'].entries()){
 gl.bindBuffer(gl.ARRAY_BUFFER,peopleBuffers[j]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(j?C:V),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(gl.getAttribLocation(program,k),3,gl.FLOAT,false,0,0)}
 gl.drawArrays(gl.TRIANGLES,0,V.length/3);V.length=C.length=0;gl.uniform1i(uniforms.actor,0);
}

function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function nearest(){return [...land].sort((a,b)=>distance(pos,{x:a.tx,z:a.tz})-distance(pos,{x:b.tx,z:b.tz}))[0]}
function toast(str){$('message').textContent=str;$('message').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('message').style.display='none',2500)}
function enter(){playing=true;$('hud').classList.add('playing');$('welcome').classList.add('hidden');$('hint').textContent='WASD or arrows to walk · Drag to look · Shift to run · Space to jump';}
function go(o){if(!o||editing)return;enter();overview=false;$('overview').classList.remove('active');pos.x=o.tx;pos.z=o.tz;if(blocked(pos.x,pos.z)){let found=false;for(let r=3;r<70&&!found;r+=3)for(let a=0;a<Math.PI*2&&!found;a+=Math.PI/8){let x=o.tx+Math.cos(a)*r,z=o.tz+Math.sin(a)*r;if(!blocked(x,z)){pos.x=x;pos.z=z;found=true}}}heading=yaw=o.yaw;pitch=o.id==='faith'?-.042:-.137;jumpY=jumpV=0;visited.add(o.name);updateDirectory();toast(o.name);drawMap();canvas.focus()}

function updateDirectory(){let el=$('destinations');el.replaceChildren();for(let o of [...land].sort((a,b)=>Number(['faith','shops'].includes(b.id))-Number(['faith','shops'].includes(a.id)))){let b=document.createElement('button');b.className='dest'+(visited.has(o.name)?' visited':'')+(o.name===lastLoc?' active':'');let dot=document.createElement('span');dot.className='dot';let n=document.createElement('span');n.textContent=o.name;let e=document.createElement('em');e.textContent=o.grid||'↗';b.append(dot,n,e);b.addEventListener('click',()=>go(o));el.append(b)}}
updateDirectory();$('overview').classList.add('active');
function refreshLabels(){$('labels').replaceChildren();for(let l of labels){let e=document.createElement('div');e.className='worldlabel';e.textContent=l.text;l.el=e;if(l.id)e.addEventListener('click',()=>{if(editing&&['faith','shops'].includes(l.id))toast('Fixed landmark on Sanchi Street');else if(editing)selectObject(l.id)});$('labels').append(e)}}
refreshLabels()
const welcomeInfo=$('welcome').querySelector('.eyebrow');welcomeInfo.textContent=legacyMode?'Original grid layout · Ghaziabad':'Map-based layout · Ghaziabad';
const layoutLink=document.createElement('a');layoutLink.href=legacyMode?'?layout=map':'?layout=legacy';layoutLink.textContent=legacyMode?'Switch to map-based campus':'Open original campus layout';layoutLink.style.cssText='display:block;color:#c7f48b;margin-top:10px;font-size:12px;text-decoration:underline;';$('welcome').append(layoutLink);
if(!legacyMode)$('welcome').querySelector('p').textContent='From the main entrance, follow the campus roads to Central Library, the lecture theatres and CS-IT.';
const minimap=$('minimap'),ctx=minimap.getContext('2d'),mapW=250,mapH=240,mapL=left,mapT=-186,scaleX=mapW/span,scaleZ=mapH/390;
const mx=x=>(x-mapL)*scaleX,mz=z=>(z-mapT)*scaleZ;
function westMap(c,X,Y,sx,sy){
 if(legacyMode)return;
 const o=westPlaces.faith;
 c.save();c.translate(X(o.x),Y(o.z));c.scale(sx,sy);c.rotate(o.rotation*Math.PI/180);
 c.fillStyle='#749c60';c.fillRect(-49,-90,70,90);c.fillStyle='#f0dcab';c.fillRect(-2.6,-62,5.2,67);c.fillRect(0,1,31,4);c.restore();
}
function mapRect(x,z,w,d,a=0){ctx.save();ctx.translate(mx(x),mz(z));ctx.scale(scaleX,scaleZ);ctx.rotate(a);ctx.fillRect(-w/2,-d/2,w,d);ctx.restore()}
function plotShape(c,shape,o){
 let p=shape?.outline;if(!p)return false;
 c.beginPath();for(let [x,z] of p)c.lineTo(x*o.width/100,z*o.depth/100);c.closePath();c.fill();return true
}
function drawMap(){
 ctx.clearRect(0,0,mapW,mapH);ctx.fillStyle='#345542';ctx.fillRect(0,0,mapW,mapH);
 ctx.fillStyle='#405d43';ctx.fillRect(mx(-180),mz(-180),360*scaleX,360*scaleZ);
 ctx.strokeStyle='#a2ba8b89';ctx.setLineDash([3,4]);ctx.lineWidth=.8;
 for(let x of GRID_LINES){ctx.beginPath();ctx.moveTo(mx(x),mz(-180));ctx.lineTo(mx(x),mz(180));ctx.stroke()}
 for(let z of GRID_LINES){ctx.beginPath();ctx.moveTo(mx(-180),mz(z));ctx.lineTo(mx(180),mz(z));ctx.stroke()}
 ctx.setLineDash([]);ctx.strokeStyle='#b2c99a';ctx.lineWidth=1.3;ctx.strokeRect(mx(-120),mz(-120),240*scaleX,240*scaleZ);
 westMap(ctx,mx,mz,scaleX,scaleZ);for(let o of roads){ctx.fillStyle=o.type==='road'?'#929a94':'#6d8170';mapRect(o.x,o.z,o.w,o.d,o.angle||0)}
 for(let wall of layout)if(linear(wall)){ctx.fillStyle=wall.kind==='steelGate'?'#b9d9ed':'#ffb695';mapRect(wall.x,wall.z,wall.width,Math.max(3,wall.depth),wall.rotation*Math.PI/180)}
 for(let o of land){if(o.desc==='sign'){ctx.fillStyle='#bce981';ctx.beginPath();ctx.arc(mx(o.x),mz(o.z),3.6,0,Math.PI*2);ctx.fill();continue}ctx.fillStyle=o.desc==='parking'?'#aeb6bf':o.desc==='garden'?'#84ad61':o.desc==='gate'?'#dfcaab':visited.has(o.name)?'#afca90':'#c78768';if(o.outline){ctx.save();ctx.translate(mx(o.x),mz(o.z));ctx.scale(scaleX,scaleZ);ctx.rotate(o.angle||0);plotShape(ctx,o,layout.find(a=>a.id===o.id));ctx.restore()}else mapRect(o.x,o.z,o.w,o.d,o.angle||0);ctx.fillStyle='#26372b';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(o.grid||'',mx(o.x),mz(o.z)+3)}
 for(let car of layout)if(car.kind==='car'){ctx.fillStyle=car.color||'#3974a4';mapRect(car.x,car.z,4,7,car.rotation*Math.PI/180)}
 for(let light of layout)if(light.kind==='lamp'){ctx.fillStyle='#ffdc85';ctx.beginPath();ctx.arc(mx(light.x),mz(light.z),2,0,Math.PI*2);ctx.fill()}
 for(let [x,z,s] of greenery){ctx.fillStyle='#23452e';ctx.beginPath();ctx.arc(mx(x),mz(z),1.3*s,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle='#cfe0b7';ctx.font='bold 9px system-ui';ctx.textAlign='left';
 for(let r=0;r<6;r++)for(let c=0;c<6;c++)ctx.fillText(GRID[r][c],mx(-176+c*60),mz(-169+r*60));
 ctx.save();ctx.translate(mx(pos.x),mz(pos.z));ctx.rotate(yaw);ctx.shadowColor='#c7f48b';ctx.shadowBlur=7;ctx.fillStyle='#dbffa3';ctx.strokeStyle='#203627';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(-5,5);ctx.lineTo(0,3);ctx.lineTo(5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
minimap.addEventListener('click',e=>{let r=minimap.getBoundingClientRect(),x=mapL+((e.clientX-r.left)/r.width*mapW)/scaleX,z=mapT+((e.clientY-r.top)/r.height*mapH)/scaleZ;let l=land.find(o=>inside(o,x,z,1));if(l){go(l);return}if(editing)return;x=clamp(x,west-2,178);z=clamp(z,-178,194);if(blocked(x,z)){toast('Choose an open area');return}enter();overview=false;$('overview').classList.remove('active');pos.x=x;pos.z=z;jumpY=jumpV=0;toast('Plot '+gridAt(x,z));drawMap();canvas.focus()});
$('start').onclick=()=>{const gate=land.find(o=>o.desc==='gate');if(gate)go(gate);else{enter();overview=false;$('overview').classList.remove('active');canvas.focus()}};$('overview').onclick=()=>{if(editing){mapAngle+=Math.PI/4;return}stopInput();enter();overview=!overview;$('overview').classList.toggle('active',overview);$('mode').textContent=overview?'BIRD’S-EYE VIEW':'FREE ROAM';if(document.pointerLockElement)document.exitPointerLock();toast(overview?'Drag to rotate the campus':'Back to free roam')};
$('light').onclick=()=>{night=!night;$('light').textContent=night?'☾ Dusk':'☀ Day';$('light').classList.toggle('active',night)};
$('help').onclick=()=>{$('keys').classList.toggle('show');$('help').classList.toggle('active')};
$('home').onclick=()=>go(land.find(x=>x.desc==='gate'));
$('fold').onclick=()=>{let isHidden=$('destinations').classList.toggle('hidden');$('fold').textContent=isHidden?'+':'−';$('fold').setAttribute('aria-label',isHidden?'Expand destinations':'Collapse destinations')};
function doJump(){if(jumpY<=.001&&!overview){jumpV=5.6;jumpY=.01}}

const held=new Map(), taps=new Map();
function resolveKey(e){
 return ({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',Space:' ',ShiftLeft:'shift',ShiftRight:'shift'})[e.code]||({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[e.key.toLowerCase()]||e.key.toLowerCase()
}
function release(id){
 let k=held.get(id);held.delete(id);
 if(k&&![...held.values()].includes(k))keys[k]=false;
}
function stopInput(){held.clear();taps.clear();keys={};drag=false}
function press(id,k){
 if(editing||held.has(id))return;
 if(!playing)enter();
 if(overview){overview=false;$('overview').classList.remove('active')}
 held.set(id,k);keys[k]=true;
 if(k===' ')doJump();
 else if(k!=='shift')taps.set(k,.145)
}
function movement(k,dt){
 const before=taps.get(k)||0;
 if(before>0)taps.set(k,Math.max(0,before-dt));
 return keys[k]||before>0
}
window.addEventListener('keydown',e=>{
 if(editing||e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 let k=resolveKey(e);
 if(['w','s','a','d','shift',' '].includes(k)){
  e.preventDefault();press(e.code||k,k)
 }
},true);
window.addEventListener('keyup',e=>release(e.code||resolveKey(e)),true);
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',stopInput);
canvas.tabIndex=0;
canvas.addEventListener('pointerdown',e=>{canvas.focus();if(!playing)enter();drag=true;prevX=e.clientX;prevY=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-prevX,dy=e.clientY-prevY;prevX=e.clientX;prevY=e.clientY;if(overview){mapAngle+=dx*.006}else{yaw+=dx*.0042;pitch=clamp(pitch-dy*.0038,-1.15,1.1)}});
canvas.addEventListener('wheel',e=>{if(overview){e.preventDefault();overviewZoom=clamp(overviewZoom+e.deltaY*.0008,.45,1.45)}},{passive:false});
canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('dblclick',()=>{if(!overview&&canvas.requestPointerLock){try{let p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch{}}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&!overview){yaw+=e.movementX*.0025;pitch=clamp(pitch-e.movementY*.0025,-1.15,1.1)}});
for(let b of document.querySelectorAll('[data-key]')){
 let k=b.dataset.key;
 b.addEventListener('pointerdown',e=>{
  e.preventDefault();canvas.focus();press(e.pointerId,k);b.setPointerCapture(e.pointerId)
 });
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>release(e.pointerId));
 b.addEventListener('click',e=>{if(e.detail===0){press('assist',k);release('assist')}})
}
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();press('jump',' ');release('jump')});
let groundFaces=soft?faces.filter(f=>f.ground).sort((a,b)=>a.y-b.y):[], solidFaces=soft?faces.filter(f=>!f.ground):[];
let lastRender='',lastDrawTime=0;
function renderSoft(m,sky,fog,tint,dark,t,cp){
  const w=canvas.width,h=canvas.height, hw=w/2,hh=h/2;
  const skyGrad=gfx.createLinearGradient(0,0,0,h);skyGrad.addColorStop(0,night?'#51506b':'#87b4d6');skyGrad.addColorStop(1,night?'#a19aa2':'#dbe9e4');gfx.fillStyle=skyGrad;gfx.fillRect(0,0,w,h);let horizon=clamp(hh*(1+Math.tan(cp)/Math.tan((overview?Math.PI/3:Math.PI/2.55)/2)),0,h);gfx.fillStyle=night?'#767d56':'#94af70';gfx.fillRect(0,horizon,w,h-horizon);
  let out=[];
  function drawFace(f,queue){
    const cx=f.center[0]-camera[0],cy=f.center[1]-camera[1],cz=f.center[2]-camera[2],dist=Math.hypot(cx,cy,cz);
    if(dist>(overview?820:116)&&!f.ground)return;
    if(f.asset&&!frontFacing(f.vertices,f.normal,camera))return;const points=f.vertices.map((p,j)=>{let q=project(p[0],p[1],p[2],m);return f.uv?[...q,...f.uv[j]]:q});if(points.every(p=>p[3]<.13))return;
    let clipped=[];for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];if(a[3]>=.13)clipped.push(a);if((a[3]>=.13)!==(b[3]>=.13)){let k=(.13-a[3])/(b[3]-a[3]);clipped.push(a.map((v,j)=>v+(b[j]-v)*k))}}
    if(clipped.length<3)return;
    let poly=clipped.map(p=>[clamp(hw*(1+p[0]/p[3]),-w*5,w*6),clamp(hh*(1-p[1]/p[3]),-h*5,h*6)]);
    if(poly.every(p=>p[0]<0)||poly.every(p=>p[0]>w)||poly.every(p=>p[1]<0)||poly.every(p=>p[1]>h))return;
    let area=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0]}if(Math.abs(area)<.2)return;
    let amt=clamp((dist-480)/370,0,1);amt=amt*amt*(3-2*amt);let cc=f.col.map((v,i)=>Math.round(255*clamp(v*tint[i]*dark*(1-amt)+fog[i]*amt,0,1)));let col='rgb('+cc.join(',')+')';
    let depth=points.reduce((sum,p)=>sum+p[3],0)/points.length;
    if(queue)out.push({poly,col,depth,asset:f.asset,uv:f.uv?clipped.map(p=>[p[4],p[5]]):null,amt});else paint(poly,col);
  }
  function paint(poly,col){gfx.fillStyle=col;gfx.beginPath();gfx.moveTo(poly[0][0],poly[0][1]);for(let i=1;i<poly.length;i++)gfx.lineTo(poly[i][0],poly[i][1]);gfx.closePath();gfx.fill();}
  for(let f of groundFaces)drawFace(f,false);
  for(let f of solidFaces)drawFace(f,true);drawPeople(t,f=>drawFace(f,true));
  function textureTriangle(img,src,dest){
   let [s0,s1,s2]=src,[d0,d1,d2]=dest,sw=img.naturalWidth,sh=img.naturalHeight;
   let sx0=s0[0]*sw,sy0=s0[1]*sh,sx1=s1[0]*sw,sy1=s1[1]*sh,sx2=s2[0]*sw,sy2=s2[1]*sh;
   let du=sx1-sx0,dv=sy1-sy0,eu=sx2-sx0,ev=sy2-sy0,det=du*ev-eu*dv;if(Math.abs(det)<1e-8)return;
   let ax=d1[0]-d0[0],ay=d1[1]-d0[1],bx=d2[0]-d0[0],by=d2[1]-d0[1];
   let a=(ax*ev-bx*dv)/det,b=(ay*ev-by*dv)/det,c=(bx*du-ax*eu)/det,d=(by*du-ay*eu)/det,tx=d0[0]-a*sx0-c*sy0,ty=d0[1]-b*sx0-d*sy0;
   let cx=(d0[0]+d1[0]+d2[0])/3,cy=(d0[1]+d1[1]+d2[1])/3;let expand=p=>{let dx=p[0]-cx,dy=p[1]-cy,len=Math.hypot(dx,dy)||1;return [p[0]+dx/len*.85,p[1]+dy/len*.85]};let q0=expand(d0),q1=expand(d1),q2=expand(d2);gfx.save();gfx.beginPath();gfx.moveTo(q0[0],q0[1]);gfx.lineTo(q1[0],q1[1]);gfx.lineTo(q2[0],q2[1]);gfx.closePath();gfx.clip();gfx.setTransform(a,b,c,d,tx,ty);gfx.drawImage(img,0,0);gfx.restore()
 }
 out.sort((a,b)=>b.depth-a.depth);for(let f of out){if(f.asset?.ready&&f.uv){if(f.amt>.02)paint(f.poly,f.col);gfx.save();gfx.globalAlpha=1-f.amt*.65;if(night)gfx.filter='brightness(70%)';for(let i=1;i<f.poly.length-1;i++)textureTriangle(f.asset.img,[f.uv[0],f.uv[i],f.uv[i+1]],[f.poly[0],f.poly[i],f.poly[i+1]]);gfx.restore()}else paint(f.poly,f.col)}
}
/* Visual campus editor. Model geometry is regenerated on an actual edit;
   map dragging uses a lightweight position preview until release. */
let editing=false,selectedId=layout[0]?.id||null,history=[],savedJSON=JSON.stringify(layout),mapDrag=null;
const editorMap=$('editorMap'), ec=editorMap.getContext('2d'),ew=310,eh=310;
const ex=x=>(x-left)/span*ew,ez=z=>(z+186)/390*eh,unx=x=>x/ew*span+left,unz=z=>z/eh*390-186;
const footprint={car:[1.98,4.5],lamp:[5,5],parking:[128,15],hostel:[38,23],mechanical:[56,21],canteen:[20,25],guard:[15,12],arc:[56,35],library:[32,22],csit:[73,47],gate:[86,16],tall:[86,27],admin:[45,31],garden:[46,46],one:[42,19],two:[46,28],three:[36,24],four:[43,22],generic:[23,15],tree:[5,5],road:[8,28]};
function getSelected(){return layout.find(o=>o.id===selectedId)}
function selectedShape(o){if(linear(o))return {x:o.x,z:o.z,w:o.width,d:o.depth,angle:o.rotation*Math.PI/180};let sz=gardenSize[o.id]||(o.kind==='photo'?[o.photo.width,o.photo.depth]:footprint[o.kind]||footprint.generic);return {x:o.x,z:o.z,w:sz[0]*o.width/100,d:sz[1]*o.depth/100,angle:o.rotation*Math.PI/180}}
function dirty(){return JSON.stringify(layout)!==savedJSON}
function stateStatus(msg){$('editStatus').textContent=msg|| (dirty()?'Unsaved changes · Save to keep this layout.':'Layout saved in this browser.');$('undoEdit').disabled=!history.length;$('deleteObject').disabled=!getSelected()||layout.length<2;}
function remember(snapshot=copy(layout)){history.push(snapshot);if(history.length>24)history.shift();stateStatus()}
function drawEditorMap(){if(!editing)return;
 ec.clearRect(0,0,ew,eh);ec.fillStyle='#263f34';ec.fillRect(0,0,ew,eh);
 ec.fillStyle='#3c6044';ec.fillRect(ex(-180),ez(-180),ex(180)-ex(-180),ez(180)-ez(-180));
 ec.setLineDash([4,4]);ec.strokeStyle='#b8cda98c';ec.lineWidth=.8;for(let x of GRID_LINES){ec.beginPath();ec.moveTo(ex(x),ez(-180));ec.lineTo(ex(x),ez(180));ec.stroke()}for(let z of GRID_LINES){ec.beginPath();ec.moveTo(ex(-180),ez(z));ec.lineTo(ex(180),ez(z));ec.stroke()}ec.setLineDash([]);ec.strokeStyle='#b2c99a';ec.lineWidth=1.2;ec.strokeRect(ex(-120),ez(-120),ex(120)-ex(-120),ez(120)-ez(-120));
 westMap(ec,ex,ez,ew/span,eh/390);
 for(let a of land.filter(o=>o.id==='faith'||o.id==='shops')){
  ec.save();ec.translate(ex(a.x),ez(a.z));ec.scale(ew/span,eh/390);ec.rotate(a.angle);
  ec.fillStyle='#e8d4ac';ec.fillRect(-a.w/2,-a.d/2,a.w,a.d);ec.restore();
  ec.fillStyle='#142e21';ec.font='bold 10px system-ui';ec.textAlign='center';ec.fillText(a.id==='faith'?'Faith Centre':'Shops',ex(a.x),ez(a.z)+3)
 }
 for(let o of roads){ec.save();ec.translate(ex(o.x),ez(o.z));ec.scale(ew/span,eh/390);ec.rotate(o.angle||0);ec.fillStyle=o.type==='road'?'#a4a89b':'#9aa7927c';ec.fillRect(-o.w/2,-o.d/2,o.w,o.d);ec.restore()}
 for(let [x,z] of greenery){if(x<-180||x>180||z<-180||z>195)continue;ec.fillStyle='#234a32';ec.beginPath();ec.arc(ex(x),ez(z),1.5,0,Math.PI*2);ec.fill()}
 for(let o of [...layout].sort((a,b)=>(a.id===selectedId?1:0)-(b.id===selectedId?1:0))){
   let s=selectedShape(o),sel=o.id===selectedId;
   ec.save();ec.translate(ex(s.x),ez(s.z));ec.scale(ew/span,eh/390);ec.rotate(s.angle);
   ec.fillStyle=sel?'#ccf58b':o.kind==='tree'||o.kind==='garden'?'#82ad60':['road','parking'].includes(o.kind)?'#a4a89b':o.kind==='gate'?'#ddc5a1':o.color||'#c78769';
   ec.strokeStyle=sel?'#ecffc7':'#243e31';ec.lineWidth=sel?1.2:.65;
   if(o.kind==='car'){ec.fillStyle=sel?'#ceff81':o.color||'#3974a4';ec.fillRect(-3,-5,6,10);ec.strokeRect(-3,-5,6,10);ec.fillStyle='#fff';ec.fillRect(-2,3,4,1)}else if(o.kind==='lamp'){ec.fillStyle=sel?'#ceff81':'#ffdc85';ec.beginPath();ec.arc(0,0,4,0,Math.PI*2);ec.fill();ec.stroke();ec.fillRect(2,-1,5,2)}else if(linear(o)){ec.fillStyle=sel?'#ceff81':o.kind==='steelGate'?'#b9d9ed':'#ffb695';ec.fillRect(-s.w/2,-1.8,s.w,3.6)}else if(plotShape(ec,land.find(a=>a.id===o.id),o)){ec.stroke()}else if(o.kind==='tree'){ec.beginPath();ec.ellipse(0,0,s.w/2,s.d/2,0,0,Math.PI*2);ec.fill();ec.stroke()}else{ec.fillRect(-s.w/2,-s.d/2,s.w,s.d);ec.strokeRect(-s.w/2,-s.d/2,s.w,s.d)}
   if(sel){ec.strokeStyle='#d9ff9e';ec.setLineDash([1.5,2]);ec.strokeRect(-s.w/2-2,-s.d/2-2,s.w+4,s.d+4);ec.setLineDash([])}
   ec.restore();if(isBuilding(o)||o.kind==='parking'||o.kind==='garden'||o.kind==='gate'){ec.fillStyle=sel?'#193323':'#223b2f';ec.font='bold 9px system-ui';ec.textAlign='center';ec.fillText(({gate:'Gate',tall:'6-storey',admin:'Admin',two:'Pillars',garden:'Garden'}[o.kind]||o.name),ex(o.x),ez(o.z)+3,Math.max(10,s.w*ew/span-3))}
 }
 ec.fillStyle='#d5e5c2';ec.font='bold 11px system-ui';ec.textAlign='left';for(let r=0;r<6;r++)for(let c=0;c<6;c++)ec.fillText(GRID[r][c],ex(-176+c*60),ez(-169+r*60));
}
function refreshSelectedLabels(){for(let l of labels)l.el?.classList.toggle('selected',editing&&l.id===selectedId)}
const plotSelect=$('plotSelect');
for(let p of plotCenters){let opt=document.createElement('option');opt.value=p.name;opt.textContent='Plot '+p.name;plotSelect.append(opt)}
plotSelect.onchange=()=>{let o=getSelected(),p=plotCenters.find(p=>p.name===plotSelect.value);if(!o||!p)return;remember();o.x=p.x;o.z=p.z;commit();stateStatus('Moved to plot '+p.name+' · Save to keep this layout.')};
const sizeControls={
 Width:['Width',45,170,5,'Length',1,100,.5],
 Depth:['Depth',45,220,5,'Thickness',.2,1.5,.1],
 Height:['Height',55,150,5,'Height',.5,6,.1]
};
function sizeOutput(field){const el=$('edit'+field);$('out'+field).textContent=el.value+(field==='Rotation'?'°':linear(getSelected())?' m':'%')}
function configureSizes(wall){
 for(const [field,settings] of Object.entries(sizeControls)){
  const [label,min,max,step]=settings.slice(wall?4:0),input=$('edit'+field);
  input.min=min;input.max=max;input.step=step;
  $('out'+field).parentNode.firstChild.nodeValue=label+' ';
 }
 $('editRotation').step=wall?1:5
}
function fillEditor(){
 let select=$('objectSelect');select.replaceChildren();for(let o of layout){let opt=document.createElement('option');opt.value=o.id;opt.textContent=(isBuilding(o)?'▦ ':o.kind==='tree'?'♣ ':o.kind==='garden'?'♧ ':o.kind==='gate'?'▥ ':'▰ ')+o.name;select.append(opt)}let o=getSelected();if(!o){selectedId=layout[0]?.id;o=getSelected()}if(!o)return;select.value=o.id;plotSelect.value='';plotSelect.options[0].textContent='Current: '+gridSpan(o.x,o.z,selectedShape(o).w,selectedShape(o).d);
 configureSizes(linear(o));$('carOptions').classList.toggle('hidden',o.kind!=='car');$('carPaint').value=o.color||'#3974a4';
 if(o.kind==='steelGate'){$('editWidth').min=2;$('editWidth').max=24;$('outWidth').parentNode.firstChild.nodeValue='Width '}
 if($('gateState')){$('gateState').classList.toggle('hidden',o.kind!=='steelGate');$('gateState').textContent=o.open?'Close gate':'Open gate'}
 $('editName').value=o.name;$('editX').min=west;$('editX').value=Math.round(o.x);$('editZ').value=Math.round(o.z);$('editRotation').value=o.rotation;$('editWidth').value=o.width;$('editDepth').value=o.depth;$('editHeight').value=o.height;
 for(let field of ['Rotation','Width','Depth','Height'])sizeOutput(field);
 $('editHeight').disabled=o.kind==='road';$('buildingOptions').classList.toggle('hidden',!isBuilding(o)||o.kind==='photo');$('photoOptions').classList.toggle('hidden',o.kind!=='photo');if(o.kind==='photo'){let q=o.photo;$('photoDetail').textContent=Object.keys(q.faces).length+' photo '+(Object.keys(q.faces).length===1?'side':'sides')+' · '+Math.round(q.width*o.width/100*10)/10+' × '+Math.round(q.depth*o.depth/100*10)/10+' × '+Math.round(q.height*o.height/100*10)/10+' m';}
 $('editFloors').min=['guard','canteen','parking'].includes(o.kind)?1:2;$('editFloors').value=o.floors;$('editWindows').value=o.windows;$('editMaterial').value=o.material;$('editColor').value=o.color||(o.material==='concrete'?'#9ba6a8':o.material==='smooth'?'#d1c8b6':o.material==='brick'?'#965743':null)||({one:'#aa6c55',two:'#a7624a',three:'#bf925e',four:'#ad6e5d',generic:'#a65f4c'}[o.kind]||'#a65f4c');
 $('originalColor').disabled=!o.color;refreshSelectedLabels();drawEditorMap();stateStatus()
}
function selectObject(id){if(layout.some(o=>o.id===id)){selectedId=id;fillEditor()}}
function commit(){rebuildScene();fillEditor();stateStatus()}
function editProperty(key,newValue){let o=getSelected();if(!o||o[key]===newValue)return;remember();o[key]=newValue;commit()}
function beginEditor(){stopInput();enter();editing=true;overview=true;night=false;$('light').textContent='☀ Day';$('light').classList.remove('active');keys={};drag=false;$('hud').classList.add('editing');$('builder').classList.remove('hidden');$('editToggle').classList.add('active');$('editToggle').textContent='Play mode';$('overview').classList.add('active');$('overview').textContent='Rotate view';$('overview').title='Rotate the 3D overview';$('hint').textContent='Drag the map to place objects · Drag scene to orbit';if(document.pointerLockElement)document.exitPointerLock();fillEditor();lastRender=''}
function closeEditor(){editing=false;$('hud').classList.remove('editing');$('builder').classList.add('hidden');$('editToggle').classList.remove('active');$('editToggle').textContent='Edit campus';$('overview').classList.remove('active');$('overview').textContent='Overview';$('overview').title="Toggle bird's-eye view";overview=false;keys={};let o=getSelected(),dest=land.find(a=>a.id===o?.id)||land.find(a=>a.desc==='gate');go(dest);refreshSelectedLabels();canvas.focus()}
$('editToggle').onclick=()=>editing?closeEditor():beginEditor();$('closeEditor').onclick=closeEditor;
$('objectSelect').onchange=e=>selectObject(e.target.value);
$('editName').onchange=e=>{let name=e.target.value.trim().slice(0,45);if(name)editProperty('name',name);else fillEditor()};
for(let [id,key,min,max] of [['editX','x',west,176],['editZ','z',west,176],['editFloors','floors',2,8]])$(id).onchange=e=>editProperty(key,Math.round(limit(e.target.value,key==='floors'&&['guard','canteen'].includes(getSelected()?.kind)?1:min,max,getSelected()?.[key]||min)));
for(let field of ['Rotation','Width','Depth','Height']){let key=field.toLowerCase(),el=$('edit'+field);el.oninput=()=>{sizeOutput(field)};el.onchange=()=>editProperty(key,Number(el.value))}
$('editWindows').onchange=e=>editProperty('windows',e.target.value);$('editMaterial').onchange=e=>editProperty('material',e.target.value);$('editColor').onchange=e=>editProperty('color',e.target.value);$('originalColor').onclick=()=>editProperty('color',null);
function addObject(kind){if(layout.length>=60){stateStatus('Up to 60 objects are supported. Delete one to add another.');return}remember();let n=layout.filter(o=>o.kind===kind).length+1,name=kind==='car'?'Car '+n:kind==='lamp'?'Street Lamp '+n:kind==='steelGate'?'Steel Gate '+n:kind==='wall'?'Brick Wall '+n:kind==='generic'?'New Building '+n:kind==='tree'?'Tree '+n:'Road '+n;
 let pt=availablePlot();
 let o={id:'obj-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),name,kind,x:pt[0],z:pt[1],rotation:0,width:100,depth:100,height:100,floors:3,windows:'standard',material:'original',color:null};if(kind==='car')o.color='#3974a4';if(kind==='steelGate')Object.assign(o,{width:6,height:2.4,depth:.3,open:false});if(kind==='wall')Object.assign(o,{width:20,height:3,depth:.4,color:'#965743',material:'brick'});layout.push(o);selectedId=o.id;commit();stateStatus(name+' added. Drag it to position.')}
$('addCar').onclick=()=>addObject('car');$('carPaint').onchange=e=>editProperty('color',e.target.value);
if($('addLamp'))$('addLamp').onclick=()=>addObject('lamp');
if($('addSteelGate'))$('addSteelGate').onclick=()=>addObject('steelGate');
if($('gateState'))$('gateState').onclick=()=>{let o=getSelected();if(o?.kind==='steelGate')editProperty('open',!o.open)};
const wallButton=$('addWall')||document.createElement('button');wallButton.id='addWall';wallButton.textContent='+ Brick wall';
wallButton.onclick=()=>{addObject('wall');$('editorMap').parentElement.scrollTop=0};
if(!wallButton.parentElement){$('closeEditor').before(wallButton);wallButton.style.cssText='background:#c7f48b;color:#173125;font-size:13px;font-weight:700;padding:0 10px'}
$('addBuilding').onclick=()=>addObject('generic');$('addTree').onclick=()=>addObject('tree');$('addRoad').onclick=()=>addObject('road');
$('deleteObject').onclick=()=>{if(layout.length<2)return;let idx=layout.findIndex(a=>a.id===selectedId);if(idx<0)return;remember();layout.splice(idx,1);selectedId=layout[Math.min(idx,layout.length-1)]?.id;commit()};
$('undoEdit').onclick=()=>{if(!history.length)return;layout=history.pop();if(!getSelected())selectedId=layout[0]?.id;commit();stateStatus('Last change undone.')};
$('resetLayout').onclick=()=>{if(!confirm('Restore the published layout for this version? You can undo this before leaving the editor.'))return;remember();layout=copy(defaultLayout);selectedId=layout[0].id;commit();stateStatus('Published layout restored. Save to keep it.')};
$('exportLayout').onclick=()=>{let blob=new Blob([JSON.stringify(layout,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=legacyMode?'akgec-campus-layout.json':'campus-map-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);stateStatus('Layout exported as JSON.')};
$('importLayout').onclick=()=>$('layoutFile').click();
$('layoutFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>25000000)throw Error('Too large');let next=cleanLayout(JSON.parse(await f.text()));if(!next||!next.length)throw Error('Invalid layout');remember();layout=next;selectedId=layout[0].id;commit();stateStatus('Layout imported. Save to keep it.')}catch(_){stateStatus('Could not import: choose a valid campus layout JSON.')}e.target.value=''};
$('saveLayout').onclick=async()=>{let b=$('saveLayout'),text=JSON.stringify(layout);b.disabled=true;b.textContent='Saving…';try{try{await layoutDB('readwrite',text)}catch(_){localStorage.setItem(STORE,text)}savedJSON=text;try{localStorage.setItem(STORE+'-expanded','1')}catch{}stateStatus('✓ Saved in this browser.');toast('Campus layout saved')}catch(e){stateStatus('Could not save: browser storage is full or unavailable. Export JSON to keep a copy.')}finally{b.disabled=false;b.textContent='Save layout'}};
function mapWorld(e){let r=editorMap.getBoundingClientRect();return {x:unx((e.clientX-r.left)/r.width*ew),z:unz((e.clientY-r.top)/r.height*eh)}}
editorMap.addEventListener('pointerdown',e=>{if(!editing)return;e.preventDefault();let p=mapWorld(e),found=[...layout].reverse().find(o=>inside(selectedShape(o),p.x,p.z,linear(o)||o.kind==='car'?4:2));if(found){selectObject(found.id);mapDrag={id:found.id,dx:found.x-p.x,dz:found.z-p.z,snapshot:copy(layout),moved:false};editorMap.setPointerCapture(e.pointerId)}else if(getSelected()){let o=getSelected();mapDrag={id:o.id,dx:0,dz:0,snapshot:copy(layout),moved:false};editorMap.setPointerCapture(e.pointerId);o.x=limit(Math.round(p.x),west,176,0);o.z=limit(Math.round(p.z),west,176,0);mapDrag.moved=true;drawEditorMap()}});
editorMap.addEventListener('pointermove',e=>{if(!mapDrag)return;let p=mapWorld(e),o=layout.find(o=>o.id===mapDrag.id);if(!o)return;let x=limit(Math.round(p.x+mapDrag.dx),west,176,0),z=limit(Math.round(p.z+mapDrag.dz),west,176,0);if(x===o.x&&z===o.z)return;o.x=x;o.z=z;mapDrag.moved=true;$('editX').value=x;$('editZ').value=z;drawEditorMap()});
function finishDrag(){if(!mapDrag)return;let d=mapDrag;mapDrag=null;if(d.moved){remember(d.snapshot);commit();stateStatus('Object moved. Save to keep this layout.')}}
editorMap.addEventListener('pointerup',finishDrag);editorMap.addEventListener('pointercancel',finishDrag);editorMap.addEventListener('lostpointercapture',finishDrag);
// Escape leaves the editor without discarding unsaved in-session work.
document.addEventListener('keydown',e=>{if(editing&&e.key==='Escape'&&!photoDialogOpen){e.preventDefault();closeEditor()}});

// Photo-import wizard. Everything is processed locally, never uploaded to a server.
let photoDialogOpen=false,photoDraft=null,photoCurrent='front',photoEditId=null,cropBounds=null,cropDrag=null,photoPending=0,photoSession=0;
const cropCanvas=$('cropCanvas'), cropCtx=cropCanvas.getContext('2d'),cw=660,ch=426;
const sideTitle={front:'Front',back:'Back',left:'Left side',right:'Right side',roof:'Roof'};
function imageFromURL(src){return new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Image could not be decoded'));img.src=src})}
function currentPhoto(){return photoDraft?.[photoCurrent]||null}
function photoStatus(message){$('photoStatus').textContent=message}
function drawCrop(){
 cropCtx.clearRect(0,0,cw,ch);cropCtx.fillStyle='#0d201c';cropCtx.fillRect(0,0,cw,ch);let q=currentPhoto();cropBounds=null;
 $('photoEmpty').classList.toggle('hidden',!!q?.img);$('emptySide').textContent='Upload '+(photoCurrent==='roof'?'roof photograph':sideTitle[photoCurrent].toLowerCase()+' façade');
 if(!q?.img)return;let iw=q.img.naturalWidth,ih=q.img.naturalHeight,scale=Math.min(cw/iw,ch/ih),w=iw*scale,h=ih*scale,x=(cw-w)/2,y=(ch-h)/2;cropBounds={x,y,w,h};
 cropCtx.drawImage(q.img,x,y,w,h);let r=q.crop,rx=x+r.x*w,ry=y+r.y*h,rw=r.w*w,rh=r.h*h;
 cropCtx.fillStyle='#071a16ae';cropCtx.fillRect(x,y,w,ry-y);cropCtx.fillRect(x,ry+rh,w,y+h-ry-rh);cropCtx.fillRect(x,ry,rx-x,rh);cropCtx.fillRect(rx+rw,ry,x+w-rx-rw,rh);
 cropCtx.strokeStyle='#ceff8c';cropCtx.lineWidth=2.2;cropCtx.strokeRect(rx,ry,rw,rh);
 cropCtx.fillStyle='#d8ffb4';for(let xx of [rx,rx+rw])for(let yy of [ry,ry+rh])cropCtx.fillRect(xx-4,yy-4,8,8);
 // A small contrasting crop label helps the user distinguish selected pixels.
 cropCtx.font='bold 12px system-ui';let label='SELECTED FAÇADE';let tw=cropCtx.measureText(label).width+14;let lx=rx+7,ly=Math.max(5,ry+7);cropCtx.fillStyle='#102d23e8';cropCtx.fillRect(lx,ly,tw,21);cropCtx.fillStyle='#d8ffb4';cropCtx.fillText(label,lx+7,ly+14)
}
function updatePhotoUI(){
 if(!photoDialogOpen)return;let tabs=$('photoTabs');tabs.replaceChildren();for(let side of photoSides){let b=document.createElement('button');b.type='button';b.className='photo-tab'+(side===photoCurrent?' active':'');b.setAttribute('aria-pressed',side===photoCurrent?'true':'false');b.setAttribute('aria-label',sideTitle[side]+(photoDraft?.[side]?' photo supplied':' photo'));b.textContent=sideTitle[side];if(photoDraft?.[side]){let mark=document.createElement('span');mark.className='check';mark.textContent=' ✓';b.append(mark)}b.onclick=()=>{photoCurrent=side;cropDrag=null;updatePhotoUI()};tabs.append(b)}
 let q=currentPhoto();$('resetCrop').disabled=!q;$('removePhoto').disabled=!q;$('photoCount').textContent=Object.keys(photoDraft||{}).length+' of 5 sides supplied. '+(photoDraft?.front?'Ready to create a photo-textured model.':'Front required.');
 $('confirmPhoto').disabled=!photoDraft?.front||photoPending>0;$('confirmPhoto').textContent=photoEditId?'Apply photo changes':'Add building to campus';drawCrop()
}
async function openPhotoDialog(obj=null){
 photoSession++;let token=photoSession;photoDialogOpen=true;photoDraft={};photoCurrent='front';photoEditId=obj?.id||null;cropDrag=null;photoPending=0;
 $('photoTitle').textContent=obj?'Edit building photographs':'Import building from photos';$('photoName').value=obj?.name||'Photo Building '+(layout.filter(o=>o.kind==='photo').length+1);
 let p=obj?.photo||{width:24,depth:16,height:12,faces:{}};$('photoWidth').value=p.width;$('photoDepth').value=p.depth;$('photoHeight').value=p.height;
 $('photoDialog').classList.remove('hidden');photoStatus('Your photos stay in this browser and your exported layout.');updatePhotoUI();$('photoName').focus();
 if(obj){let entries=Object.entries(p.faces||{});photoPending=entries.length;updatePhotoUI();for(let [side,data] of entries){try{let img=await imageFromURL(data);if(!photoDialogOpen||token!==photoSession)return;photoDraft[side]={img,encoded:data,crop:{x:0,y:0,w:1,h:1}}}catch(_){photoStatus('A saved side could not be decoded. You can replace it.')}finally{if(token===photoSession){photoPending=Math.max(0,photoPending-1);updatePhotoUI()}}}}
}
function closePhotoDialog(){photoDialogOpen=false;photoSession++;photoDraft=null;photoPending=0;cropDrag=null;$('photoDialog').classList.add('hidden');$('photoFile').value='';$('addPhoto').focus()}
$('addPhoto').onclick=()=>{if(layout.length>=60){stateStatus('The campus supports up to 60 objects. Delete one before adding another.');return}openPhotoDialog()};
$('editPhotos').onclick=()=>{let o=getSelected();if(o?.kind==='photo')openPhotoDialog(o)};
$('closePhoto').onclick=closePhotoDialog;
$('photoDialog').addEventListener('pointerdown',e=>{if(e.target===$('photoDialog'))closePhotoDialog()});
document.addEventListener('keydown',e=>{if(photoDialogOpen&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePhotoDialog()}},true);
$('uploadPhoto').onclick=()=>$('photoFile').click();
async function handlePhotoFile(file){
 if(!file||!photoDialogOpen)return;
 if(file.size>30000000){photoStatus('Please choose an image smaller than 30 MB.');return}
 if(!file.type.startsWith('image/')||/svg/i.test(file.type)){photoStatus('Choose a JPG, PNG, WebP or another supported photograph.');return}
 let side=photoCurrent,token=photoSession;photoPending++;photoStatus('Reading '+sideTitle[side].toLowerCase()+' photo…');updatePhotoUI();let url=URL.createObjectURL(file);
 try{
   let original=await imageFromURL(url),iw=original.naturalWidth,ih=original.naturalHeight;if(!iw||!ih)throw Error('Empty image');
   // Restrict the working image size so very large phone photos behave well.
   let ratio=Math.min(1,1600/Math.max(iw,ih)),scratch=document.createElement('canvas');scratch.width=Math.round(iw*ratio);scratch.height=Math.round(ih*ratio);let c=scratch.getContext('2d');c.fillStyle='#e8dfd1';c.fillRect(0,0,scratch.width,scratch.height);c.drawImage(original,0,0,scratch.width,scratch.height);
   let img=await imageFromURL(scratch.toDataURL('image/jpeg',.92));if(!photoDialogOpen||token!==photoSession)return;
   photoDraft[side]={img,crop:{x:0,y:0,w:1,h:1}};photoStatus(sideTitle[side]+' photo ready. Drag around the façade to crop it.');
 }catch(e){if(token===photoSession)photoStatus('Could not read that photo. Try a JPG, PNG or WebP file.')}
 finally{URL.revokeObjectURL(url);if(token===photoSession){photoPending=Math.max(0,photoPending-1);updatePhotoUI()}}
}
$('photoFile').onchange=e=>{let f=e.target.files[0];e.target.value='';handlePhotoFile(f)};
$('photoStage').addEventListener('dragover',e=>{e.preventDefault();$('photoStage').style.borderColor='#ceff8c'});
$('photoStage').addEventListener('dragleave',()=>$('photoStage').style.borderColor='');
$('photoStage').addEventListener('drop',e=>{e.preventDefault();$('photoStage').style.borderColor='';handlePhotoFile(e.dataTransfer.files[0])});
function cropPoint(e){let rect=cropCanvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*cw,y=(e.clientY-rect.top)/rect.height*ch,b=cropBounds;return {x:clamp((x-b.x)/b.w,0,1),y:clamp((y-b.y)/b.h,0,1)}}
cropCanvas.addEventListener('pointerdown',e=>{e.preventDefault();let q=currentPhoto();if(!q||!cropBounds){$('photoFile').click();return}
 let pt=cropPoint(e);cropDrag={start:pt,old:{...q.crop},side:photoCurrent,moved:false};cropCanvas.setPointerCapture(e.pointerId)
});
cropCanvas.addEventListener('pointermove',e=>{if(!cropDrag||cropDrag.side!==photoCurrent||!cropBounds)return;let p=cropPoint(e),s=cropDrag.start,q=currentPhoto(),w=Math.abs(p.x-s.x),h=Math.abs(p.y-s.y);if(w<.01||h<.01)return;cropDrag.moved=true;q.crop={x:Math.min(s.x,p.x),y:Math.min(s.y,p.y),w,h};drawCrop()});
function finishCrop(){if(!cropDrag)return;let old=cropDrag,q=currentPhoto();cropDrag=null;if(!old.moved||q.crop.w<.035||q.crop.h<.035){q.crop=old.old;drawCrop();return}photoStatus(sideTitle[photoCurrent]+' cropped. Change sides or add the building.')}
cropCanvas.addEventListener('pointerup',finishCrop);cropCanvas.addEventListener('pointercancel',finishCrop);cropCanvas.addEventListener('lostpointercapture',finishCrop);
$('resetCrop').onclick=()=>{let q=currentPhoto();if(q){q.crop={x:0,y:0,w:1,h:1};drawCrop();photoStatus('Full photo selected.')}};
$('removePhoto').onclick=()=>{if(photoDraft){delete photoDraft[photoCurrent];updatePhotoUI();photoStatus(sideTitle[photoCurrent]+' photo removed.')}};
function encodeCrop(q){
 let img=q.img,r=q.crop;if(q.encoded&&r.x===0&&r.y===0&&r.w===1&&r.h===1)return q.encoded;let w=Math.max(1,Math.round(img.naturalWidth*r.w)),h=Math.max(1,Math.round(img.naturalHeight*r.h)),ratio=Math.min(1,1200/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));let cx=c.getContext('2d');cx.fillStyle='#d1c6b5';cx.fillRect(0,0,c.width,c.height);cx.drawImage(img,Math.round(r.x*img.naturalWidth),Math.round(r.y*img.naturalHeight),w,h,0,0,c.width,c.height);
 let quality=.88,out=c.toDataURL('image/jpeg',quality);while(out.length>320000&&quality>.45){quality-=.09;out=c.toDataURL('image/jpeg',quality)}if(out.length>500000){let reduced=document.createElement('canvas');reduced.width=Math.max(1,Math.round(c.width*.65));reduced.height=Math.max(1,Math.round(c.height*.65));reduced.getContext('2d').drawImage(c,0,0,reduced.width,reduced.height);out=reduced.toDataURL('image/jpeg',.72)}return out
}
$('confirmPhoto').onclick=()=>{
 if(!photoDraft?.front||photoPending)return;let name=$('photoName').value.trim().slice(0,45)||'Photo Building';let w=Number($('photoWidth').value),d=Number($('photoDepth').value),h=Number($('photoHeight').value);
 if(!Number.isFinite(w)||!Number.isFinite(d)||!Number.isFinite(h)||w<4||w>70||d<4||d>55||h<3||h>45){photoStatus('Enter width 4–70 m, depth 4–55 m and height 3–45 m.');return}
 try{let textures={};for(let side of photoSides)if(photoDraft[side])textures[side]=encodeCrop(photoDraft[side]);let data=cleanPhoto({width:w,depth:d,height:h,faces:textures});if(!data.faces.front)throw Error('Missing front texture');remember();
  let target=layout.find(o=>o.id===photoEditId);if(target){target.photo=data;target.name=name;selectedId=target.id}
  else{if(layout.length>=60)throw Error('Campus full');let pt=availablePlot();let o={id:'photo-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),name,kind:'photo',x:pt[0],z:pt[1],rotation:0,width:100,depth:100,height:100,floors:3,windows:'standard',material:'original',color:null,photo:data};layout.push(o);selectedId=o.id;}
  closePhotoDialog();commit();stateStatus(name+' placed. Drag it on the map, then Save layout.');toast('Photo building ready');
 }catch(e){photoStatus('The building could not be added. Try a smaller photo or reduce the number of objects.')}
};

function rebuildScene(){
 generateScene();
 if(soft){groundFaces=faces.filter(f=>f.ground).sort((a,b)=>a.y-b.y);solidFaces=faces.filter(f=>!f.ground)}else{for(let [key,arr] of [['p',V],['c',C]]){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW)}count=V.length/3;V.length=C.length=0}
 bake();populate();sceneVersion++;lastRender='';lastLoc='';refreshLabels();updateDirectory();drawMap();drawEditorMap();refreshSelectedLabels();
}
function animate(t){let dt=Math.min(.12,Math.max(0,(t-frameTime)/1000||0));frameTime=t;resize();
if(!overview){if(keys.arrowleft)yaw-=dt*1.6;if(keys.arrowright)yaw+=dt*1.6;if(keys.arrowup)pitch=clamp(pitch+dt*1.2,-1.15,1.1);if(keys.arrowdown)pitch=clamp(pitch-dt*1.2,-1.15,1.1);
let oldX=pos.x,oldZ=pos.z;let f=Number(movement("w",dt))-Number(movement("s",dt)),s=Number(movement("d",dt))-Number(movement("a",dt)),speed=keys.shift?6.7:2.75;
if(f||s){let mag=Math.hypot(f,s),dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)/mag*speed*dt,dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)/mag*speed*dt;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.35));for(let j=0;j<steps;j++){if(!blocked(pos.x+dx/steps,pos.z))pos.x+=dx/steps;if(!blocked(pos.x,pos.z+dz/steps))pos.z+=dz/steps;}}
if(jumpY>0||jumpV>0){jumpV-=dt*13.5;jumpY+=jumpV*dt;if(jumpY<=0){jumpV=0;jumpY=0}}const moved=Math.hypot(pos.x-oldX,pos.z-oldZ);
walking+=((moved>.0001?1:0)-walking)*Math.min(1,dt*15);
if(moved>.0001){
 let delta=Math.atan2(pos.x-oldX,oldZ-pos.z)-heading;
 heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*14);
 stride+=moved*(keys.shift?3.6:5.1)
}
pitch=clamp(pitch,-.84,.21);
let desired=keys.shift&&moved?4.95:4.05;
const shrine=land.find(p=>p.id==='faith');
if(shrine&&inside(shrine,pos.x,pos.z,2)){pitch=Math.max(pitch,-.29);desired=2.42}
const fx=Math.sin(yaw),fz=-Math.cos(yaw);
for(let s=.16;s<desired;s+=.14)if(blocked(pos.x-fx*s,pos.z-fz*s)){desired=Math.max(.32,s-.18);break}
armLength=Math.min(desired,armLength+dt*6);
camera=[pos.x-fx*armLength,1.65+jumpY*.79-Math.tan(pitch)*armLength+Math.max(0,1.6-armLength)*.68,pos.z-fz*armLength];

if(shrine&&armLength>1.85){
 const blend=clamp((12-distance(pos,shrine))/5,0,1);
 const offset=blend*.97;
 if(!blocked(camera[0]+offset*Math.cos(yaw),camera[2]+offset*Math.sin(yaw))){
  camera[0]+=offset*Math.cos(yaw);camera[2]+=offset*Math.sin(yaw);
  camera[1]+=blend*.22;
 }
}
}else{camera=[Math.sin(mapAngle)*340*overviewZoom,270*overviewZoom,Math.cos(mapAngle)*340*overviewZoom]}
let cy=overview?mapAngle+Math.PI: yaw,cp=overview?-Math.atan2(camera[1]-1,340*overviewZoom):pitch;
// overview looks toward campus center.
if(overview)cy=-mapAngle;else if(armLength<1.6)cp=Math.atan2(1.36-camera[1]+jumpY,armLength);
let proj=perspective(overview?Math.PI/2.84:Math.PI/2.55,canvas.width/canvas.height,.10,950);if(editing&&innerWidth>700)proj[8]=.26;let m=mul(proj,view(camera,cy,cp));
let fog=night?[.48,.46,.57]:[.73,.82,.86];let sky=night?[.36,.34,.47]:[.60,.76,.86];let tint=night?[1.14,.88,.82]:[1.04,1.04,1.0], dark=night?.69:1;if(soft){let k=[...camera,cy,cp,canvas.width,canvas.height,night,sceneVersion].join(',');if((!overview||k!==lastRender)&&t-lastDrawTime>45){lastRender=k;lastDrawTime=t;renderSoft(m,sky,fog,tint,dark,t,cp)}}else{gl.useProgram(program);for(let key of ['p','c']){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[key]);let l=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(uniforms.vp,false,m);gl.uniform3fv(uniforms.eye,camera);gl.uniform3fv(uniforms.fog,fog);gl.uniform3fv(uniforms.tint,tint);gl.uniform1f(uniforms.darkness,dark);gl.uniform1f(uniforms.time,t*.001);gl.drawArrays(gl.TRIANGLES,0,count);drawPeople(t);
if(!photosDisabled){
 try{drawPhotoGL(m,camera,fog,tint,dark)}
 catch(err){
  // Building meshes still render if a sign texture or its shader fails.
  photosDisabled=true;
  gl.disable(gl.POLYGON_OFFSET_FILL);
  console.warn('Photo overlay unavailable',err);
 }
}
}
for(let l of labels){let lx=l.x,ly=l.y,lz=l.z;let landmark=land.find(a=>a.id===l.id)||land.find(a=>a.name===l.text);if(overview&&landmark){lx=landmark.x;lz=landmark.z;ly=landmark.top||3;}let p=project(lx,ly,lz,m),dist=Math.hypot(lx-camera[0],ly-camera[1],lz-camera[2]);let occluded=false;if(!overview){for(let f=.1;f<.93;f+=.10){let xx=camera[0]+(lx-camera[0])*f,zz=camera[2]+(lz-camera[2])*f;if(colliders.some(o=>inside(o,xx,zz,-.15))){occluded=true;break}}}let show=!occluded&&p[3]>0&&Math.abs(p[0]/p[3])<.95&&Math.abs(p[1]/p[3])<.92&&dist<(overview?720:100);if(show){l.el.style.display='block';l.el.style.left=((p[0]/p[3]+1)*.5*innerWidth)+'px';l.el.style.top=((1-p[1]/p[3])*.5*innerHeight)+'px';l.el.style.opacity=overview?.85:clamp((65-dist)/18,0,1)}else l.el.style.display='none'}
let n=nearest();if(n&&n.name!==lastLoc){lastLoc=n.name;$('loc').textContent=n.name;if(distance(pos,{x:n.tx,z:n.tz})<15)visited.add(n.name);updateDirectory()}if(t-lastMap>90){lastMap=t;drawMap();let deg=((Math.round(yaw*180/Math.PI)%360)+360)%360;let dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8];$('compass').innerHTML='<span>'+dir+'</span> &nbsp; '+String(deg).padStart(3,'0')+'°';$('mode').textContent=editing?'BUILDER MODE':overview?'BIRD’S-EYE VIEW':'FREE ROAM'}
requestAnimationFrame(animate)}
function startWalk(){stopInput();
const entrance=land.find(o=>o.desc==='gate');
if(!legacyMode&&entrance&&Math.hypot(entrance.x+165,entrance.z+91)<1&&!blocked(-157,-81)){
 jumpV=jumpY=0;armLength=4.05;
 enter();overview=false;pos.x=-157;pos.z=-81;heading=yaw=2.56;pitch=-.123;
 $('overview').classList.remove('active');canvas.focus();
}else $('start').click();
}
$('home').onclick=startWalk;
$('faithGo').hidden=legacyMode;
$('faithGo').onclick=()=>{stopInput();go(land.find(o=>o.id==='faith'))};
startWalk();
$('fold').click();
requestAnimationFrame(animate);
}
