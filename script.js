const $=id=>document.getElementById(id), c=$('world'), g=c.getContext('2d');
const names={wood:'🪵 Дерево',stone:'🪨 Каміння',wool:'🧶 Вовна',raw:'🥩 Сира баранина',food:'🍖 Смажена баранина',bed:'🛏 Ліжко',oven:'🔥 Піч',table:'🪑 Стіл',chest:'📦 Скриня'};
let p={x:0,y:0,seed:Math.random()*10000,inv:Object.fromEntries(Object.keys(names).map(k=>[k,0])),houses:{},removed:{},hunger:100,hp:100,steps:0,room:null,rx:2,ry:4};
try{let old=localStorage.getItem('blockworld04');if(old)p=JSON.parse(old)}catch(e){}
const parts={floor:'🟫 Підлога',wall:'🪵 Дерев’яна стіна',stonewall:'🧱 Кам’яна стіна',door:'🚪 Двері',window:'🪟 Вікно',roof:'🏠 Дах'};
Object.assign(names,parts); for(const k in names)p.inv[k]??=0; p.parts??={}; p.room=null;
let selected=null, preview=null, rotation=0;
const key=(x,y)=>x+','+y, here=()=>key(p.x,p.y), room=()=>p.houses[p.room];
function rand(x,y){let n=Math.sin(x*127.1+y*311.7+p.seed)*43758.5453;return n-Math.floor(n)}
function tile(x,y){if(village?.zone?.has(key(x,y)))return 0;if(Math.abs(x)<2&&Math.abs(y)<2)return 0;let n=rand(Math.floor(x/4),Math.floor(y/4));return n<.12?3:n<.34?2:n<.64&&rand(x,y)<.65?1:0}
// 16x16 chunks; only the surrounding 3x3 are simulated.
const SIZE=16, dirs=[[1,0],[0,1],[-1,0],[0,-1]];
p.animals ||= {}; p.chunks ||= {};
const chunk=(x,y)=>key(Math.floor(x/SIZE),Math.floor(y/SIZE));
let active=new Set(), buckets=new Map(), motion=new Map(), camera={x:p.x,y:p.y}, walkUntil=0, facing=1;
function solid(x,y){if(villageBuilding(x,y))return true;let k=key(x,y),t=tile(x,y);return !!p.parts[k]?.furniture||t===3||!!p.houses[k]||((t===1||t===2)&&!p.removed[k])}
function indexAnimals(){buckets=new Map();for(let a of Object.values(p.animals)){let k=chunk(a.x,a.y);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(a)}}
function activate(){let cx=Math.floor(p.x/SIZE),cy=Math.floor(p.y/SIZE);active=new Set();for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){let X=cx+i,Y=cy+j,k=key(X,Y);active.add(k);if(p.chunks[k])continue;p.chunks[k]=true;let count=0;for(let y=Y*SIZE;y<(Y+1)*SIZE;y++)for(let x=X*SIZE;x<(X+1)*SIZE;x++){if(village?.zone.has(key(x,y))||count>=5||tile(x,y)!==0||solid(x,y)||p.removed['s'+key(x,y)]||Object.values(p.animals).some(a=>a.x===x&&a.y===y))continue;if(rand(x+91,y-42)<.045||(x===2&&y===0)){let id='sheep:'+key(x,y);p.animals[id]={id,x,y,dir:Math.floor(rand(x+4,y+8)*4),state:'idle'};count++}}}indexAnimals()}
function sheep(x,y){return (buckets.get(chunk(x,y))||[]).find(a=>a.x===x&&a.y===y)}
function animalTick(){if(p.room||document.hidden)return;let occupied=new Set(Object.values(p.animals).map(a=>key(a.x,a.y)));for(let k of active)for(let a of buckets.get(k)||[]){if(Math.random()<.32){a.state=Math.random()<.5?'graze':'idle';continue}let choices=[a.dir,(a.dir+1)%4,(a.dir+3)%4,(a.dir+2)%4];if(Math.random()<.2)choices.unshift(Math.floor(Math.random()*4));for(let d of choices){let [dx,dy]=dirs[d],x=a.x+dx,y=a.y+dy;if(village?.zone.has(key(x,y))||!active.has(chunk(x,y))||edgeBlocked(a.x,a.y,x,y)||solid(x,y)||occupied.has(key(x,y))||(x===p.x&&y===p.y))continue;occupied.delete(key(a.x,a.y));motion.set(a.id,{x:a.x,y:a.y,t:performance.now()});a.x=x;a.y=y;a.dir=d;a.state='walk';occupied.add(key(x,y));break}}indexAnimals();save()}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function poly(points,col){g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
// Hand-drawn pixel sprites, no external assets.
function sprite(X,Y,rows,palette,scale=2){rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(palette[v])rect(X+x*scale,Y+y*scale,scale,scale,palette[v])}))}
const art={
 tree:[['......dd........','....ddggdd......','...dggllggd.....','..dggllllggd....','.dggllgglgggd...','.dggggggggggd...','dgglggggllgggd..','dgggglgggggggd..','.dggggggggggd...','..ddggggggdd....','....dddddd......','......btb.......','......btb.......','.....bbtb.......','....ssssss......'],{d:'#234c35',g:'#397a43',l:'#64a653',b:'#67432e',t:'#a47846',s:'#496c3c'}],
 rock:[['................','................','................','.....dddd.......','....dllll d......'.replace(' ',''),'...dllmmmd......','..dllmmmmmd.....','..dmmmmmmmd.....','.dmmmmdmmmd.....','.dmmddddmmdd....','..dddddddddd....','...ssssssss.....'],{d:'#505b60',l:'#c3c8b6',m:'#89958f',s:'#496c3c'}],
 sheep:[['................','................','................','...ddddddd......','..dwwlwwwwd.....','.dwwwwwwlwwdd...','.dwlwwwwwwdbbd..','.dwwwwlwwwdbebd.','..dwwwwwwwdbbbd.','...ddddddddddd..','....b....b......','....d....d......'],{d:'#554e48',w:'#f3ead4',l:'#fff9e9',b:'#9b8978',e:'#292a2c'}],
 house:[['.......dd.......','......drrd......','.....drrrrd.....','....drrhrrrd....','...drrrrrrrrd...','..drrhrrhrrrrd..','.drrrrrrrrrrrrd.','dddddddddddddddd','.bttttttttttttb.','.btwwttttwwttb.','.btwwtddtwwttb.','.bttttdbdttttb.','.bttttdbdttttb.','.bbbbbbbbbbbbbb.'],{d:'#633d35',r:'#ac5840',h:'#d17b51',b:'#795238',t:'#d7b47a',w:'#83b9bf'}],
 player:[['......dddd......','.....dhhhhd.....','.....dffffd.....','.....dfefed.....','......ffff......','....dccccccd....','....fccccc cf....'.replace(' ',''),'....fccccc cf....'.replace(' ',''),'.....dccccd.....','.....dppppd.....','.....pp..pp.....','.....dd..dd.....'],{d:'#42372f',h:'#795039',f:'#e9b78b',e:'#39343b',c:'#4ca8b1',p:'#394e69'}]
};
function paint(t,X,Y){sprite(X,Y,...art[t])}
function world(){let now=performance.now(), bx=Math.floor(camera.x),by=Math.floor(camera.y);for(let j=-1;j<11;j++)for(let i=-1;i<11;i++){
let x=bx+i-5,y=by+j-5,X=Math.round((x-camera.x+5)*32),Y=Math.round((y-camera.y+5)*32),t=tile(x,y),k=key(x,y);
rect(X,Y,32,32,t===3?'#397fa0':'#78a452');
for(let n=0;n<24;n++){let a=Math.floor(rand(x*37+n,y*13)*31),b=Math.floor(rand(x*19,y*41+n)*31);rect(X+a,Y+b,2,1,t===3?'#4c91ad':n%3===0?'#91b665':'#69954a')}
if(t===3){for(let n=0;n<3;n++){let a=2+Math.floor(rand(x+n,y)*20),b=4+n*9;rect(X+a,Y+b,8,1,'#77b8c7');rect(X+a+2,Y+b+1,4,1,'#559bb5')}continue}
if(rand(x+8,y)<.16){rect(X+6,Y+22,2,5,'#4c783c');rect(X+4,Y+20,6,3,'#e9d58c');rect(X+6,Y+20,2,2,'#fff0b0')}
if(p.houses[k])paint('house',X,Y);else if(!p.removed[k]){if(t===1)paint('tree',X,Y);if(t===2)paint('rock',X,Y)}
if(village?.roads.has(k)){rect(X,Y,32,32,'#b7a078');for(let n=0;n<8;n++)rect(X+Math.floor(rand(x+n,y)*30),Y+Math.floor(rand(x,y+n)*30),2,1,'#9c8968')}if(village?.fields.has(k)){rect(X,Y,32,32,'#89623c');for(let n=4;n<32;n+=8){rect(X+n,Y+4,3,24,'#a9b94d')}} drawPart(k,X,Y);
}drawStructures(bx,by);for(let k of active)for(let a of buckets.get(k)||[]){let m=motion.get(a.id),q=m?Math.min(1,(now-m.t)/320):1;let X=Math.round(((m?m.x+(a.x-m.x)*q:a.x)-camera.x+5)*32),Y=Math.round(((m?m.y+(a.y-m.y)*q:a.y)-camera.y+5)*32);if(X<-32||Y<-32||X>320||Y>320)continue;g.save();g.translate(X+16,Y);g.scale(a.dir===2?-1:1,1);paint('sheep',-16,q<1?Math.round(Math.sin(q*Math.PI*4)*2):0);g.restore()}
drawVillage();
rect(167,184,18,4,'#496c3c');g.save();g.translate(176,160);g.scale(facing,1);let walking=now<walkUntil;paint('player',-16,walking?Math.round(Math.sin(now/45)*2):0);if(walking){rect(-6,20,4,5+Math.round(Math.sin(now/45)*2),'#394e69');rect(4,20,4,5-Math.round(Math.sin(now/45)*2),'#394e69')}g.restore();overlay();drawPreview()}

// Orthographic 3D projection, with height and three visible faces.
function project(x,y,z=0){return [160+(x-y)*26,85+(x+y)*14-z*26]}
function cube(x,y,z,w,d,h,colors){let a=project(x,y,z),b=project(x+w,y,z),cc=project(x+w,y+d,z),dd=project(x,y+d,z),A=project(x,y,z+h),B=project(x+w,y,z+h),C=project(x+w,y+d,z+h),D=project(x,y+d,z+h);poly([dd,cc,C,D],colors[1]);poly([b,cc,C,B],colors[2]);poly([A,B,C,D],colors[0])}
function interior(){rect(0,0,320,320,'#202a28');for(let i=0;i<5;i++){cube(i,0,0,1,.12,2,['#d7b788','#94734f','#795c40']);cube(0,i,0,.12,1,2,['#d7b788','#94734f','#795c40'])}for(let y=0;y<5;y++)for(let x=0;x<5;x++)poly([project(x,y),project(x+1,y),project(x+1,y+1),project(x,y+1)],(x+y)%2?'#a17b50':'#bd9564');let objects=Object.entries(room()).map(([k,t])=>{let [x,y]=k.split(',').map(Number);return{x,y,t}});objects.push({x:p.rx,y:p.ry,t:'player'});objects.sort((a,b)=>a.x+a.y-b.x-b.y);for(let {x,y,t} of objects){x+=.12;y+=.12;if(t==='bed'){cube(x,y,0,.76,.76,.22,['#a87948','#694628','#805433']);cube(x,y,.22,.76,.76,.17,['#b64c45','#8a302d','#9d3a33']);cube(x,y,.39,.76,.24,.09,['#fff3d7','#c9c4ad','#ddd5bf'])}else if(t==='oven'){cube(x,y,0,.76,.76,.8,['#929a9a','#535b60','#697477']);cube(x+.17,y+.77,.16,.4,.02,.3,['#f5a342','#f5a342','#b45a20'])}else if(t==='table'){for(let a of [0,.6])for(let b of [0,.6])cube(x+a,y+b,0,.12,.12,.65,['#a77b4c','#65472f','#795537']);cube(x,y,.65,.76,.76,.13,['#c69b63','#805634','#9b7047'])}else if(t==='chest'){cube(x,y,0,.76,.76,.55,['#c78b3e','#895421','#a86a2c']);cube(x+.32,y+.77,.2,.13,.02,.15,['#ffe08b','#ffe08b','#c5a344'])}else{cube(x+.18,y+.18,0,.4,.4,.55,['#46b5c3','#287d91','#3399a6']);cube(x+.15,y+.15,.55,.46,.46,.35,['#e7b98a','#c38c61','#d5a274'])}}g.fillStyle='#fff';g.font='12px monospace';void 0}
function save(){try{localStorage.setItem('blockworld04',JSON.stringify(p));return true}catch(e){return false}}
function draw(){p.room?interior():world();$('stats').textContent=`❤️ ${p.hp} | 🍗 ${p.hunger} | ${p.room?'🏠 Дім':'📍 '+here()}`;if(!$('bag').hidden)renderBag();$('actions').replaceChildren();let actions=p.room?[['Вийти',exit],['Поставити ліжко',()=>place('bed')],['Поставити піч',()=>place('oven')],['Поставити стіл',()=>place('table')],['Поставити скриню',()=>place('chest')],['🍳 Смажити',cook],['💤 Спати',sleep],['Забрати меблі',pickup]]:[['🎒 Вибрати деталь',()=>togglePanel('bag')],['🔨 Демонтаж',()=>{selected='remove';preview=null;rotation=0;closePanels();refreshPlacement()}],['🍳 Смажити',cookOutside],['💤 Спати',sleepOutside]];actions.push(['🍖 Їсти',eat]);for(let [label,fn] of actions)add($('actions'),label,fn)}
function add(el,label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;el.append(b)}
function msg(t){$('message').textContent=t;clearTimeout(msg.timer);if(t)msg.timer=setTimeout(()=>{$('message').textContent=''},2200);draw();save()}
function tick(){if(++p.steps%5===0)p.hunger=Math.max(0,p.hunger-2);if(!p.hunger)p.hp=Math.max(1,p.hp-1)}
function move(dx,dy){if(p.room){let x=p.rx+dx,y=p.ry+dy;if(x<0||y<0||x>4||y>4)return msg('Стіна');if(room()[key(x,y)])return msg('Тут меблі');p.rx=x;p.ry=y}else{let nx=p.x+dx,ny=p.y+dy;if(edgeBlocked(p.x,p.y,nx,ny))return msg('Стіна');if(solid(nx,ny)&&!p.houses[key(nx,ny)])return msg('Перешкода');if(sheep(nx,ny))return msg('Тут вівця');p.x=nx;p.y=ny;if(dx)facing=dx;walkUntil=performance.now()+220;activate()}tick();msg('')}
const nearby=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
function collect(t){for(let [dx,dy] of nearby){let x=p.x+dx,y=p.y+dy,k=key(x,y);if(tile(x,y)===t&&!p.removed[k]&&!p.houses[k]){p.removed[k]=true;p.inv[t===1?'wood':'stone']+=t===1?3:2;tick();return msg('Ресурс отримано')}}msg('Підійди ближче')}
function hunt(){for(let [dx,dy] of nearby){let x=p.x+dx,y=p.y+dy;let a=sheep(x,y);if(a){delete p.animals[a.id];motion.delete(a.id);indexAnimals();p.inv.wool+=2;p.inv.raw+=2;tick();return msg('+2 вовни, +2 баранини')}}msg('Підійди до вівці')}
function pay(cost){if(Object.entries(cost).some(([k,n])=>p.inv[k]<n))return false;for(let k in cost)p.inv[k]-=cost[k];return true}
function build(){if(solid(p.x,p.y)&&!p.houses[here()]||sheep(p.x,p.y))return msg('Потрібна вільна земля');if(p.houses[here()])return msg('Тут вже є дім');if(!pay({wood:6,stone:4}))return msg('Потрібно 6 дерева + 4 каміння');p.houses[here()]={};msg('Дім готовий')}
function enter(){if(!p.houses[here()])return msg('Стань на клітинку будинку');p.room=here();p.rx=2;p.ry=4;msg('Ти вдома!')}
function exit(){p.room=null;camera={x:p.x,y:p.y};msg('Ти надворі')}
function place(t){if(!p.inv[t])return msg('Спочатку скрафти предмет');let k=key(p.rx,p.ry);if(room()[k])return msg('Місце зайняте');let spot=nearby.slice(1).map(([dx,dy])=>[p.rx+dx,p.ry+dy]).find(([x,y])=>x>=0&&x<5&&y>=0&&y<5&&!(x===2&&y===4)&&!room()[key(x,y)]);if(!spot)return msg('Немає місця поруч');room()[key(...spot)]=t;p.inv[t]--;msg('Меблі поставлено поруч')}
function adjacent(t){return nearby.find(([dx,dy])=>room()[key(p.rx+dx,p.ry+dy)]===t)}
function pickup(){for(let [dx,dy] of nearby){let k=key(p.rx+dx,p.ry+dy),t=room()[k];if(t){p.inv[t]++;delete room()[k];return msg('Меблі в інвентарі')}}msg('Підійди до меблів')}
function cook(){if(!adjacent('oven'))return msg('Підійди до печі');if(!pay({raw:1,wood:1}))return msg('Потрібні баранина та дерево');p.inv.food++;msg('Баранина готова')}
function eat(){if(!pay({food:1}))return msg('Немає готової їжі');p.hunger=Math.min(100,p.hunger+25);p.hp=Math.min(100,p.hp+5);msg('Смачного!')}
function sleep(){if(!adjacent('bed'))return msg('Підійди до ліжка');p.hp=Math.min(100,p.hp+20);msg('Ти відпочив')}
for(let [t,cost] of Object.entries({bed:{wool:3,wood:4},oven:{stone:8,wood:2},table:{wood:4},chest:{wood:8}}))add($('craft'),names[t]+' ('+Object.entries(cost).map(([k,n])=>n+' '+names[k]).join(' + ')+')',()=>{if(!pay(cost))return msg('Не вистачає ресурсів');p.inv[t]++;msg('Створено: '+names[t])});

// Village and touch navigation. Existing terrain and saves are retained.
var route=[], pending=null, villagers=[], village=null, talking=null;
function villageBuilding(x,y){return false}
function initVillage(){
 const roles=['Староста','Коваль','Фермер','Фермер','Фермер','Пастух','Пастух','Лісоруб','Лісоруб','Торговець','Торговець','Трактирник','Охоронець','Охоронець','Лікар','Житель','Житель','Житель','Житель','Житель'];
 if(!p.village)p.village={x:18,y:-9};
 if(!p.expansion){let found=null;const occupied=new Set([...Object.keys(p.parts),...Object.keys(p.houses),...Object.keys(p.removed),...Object.keys(edges).map(k=>k.split(':')[0]),here()]);
 for(let r=0;r<30&&!found;r++)for(let dy=-r;dy<=r&&!found;dy++)for(let dx=-r;dx<=r&&!found;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;let x=p.village.x+dx*8,y=p.village.y+dy*8;let ok=true;for(let j=-1;j<=25&&ok;j++)for(let i=-1;i<=33;i++)if(occupied.has(key(x+i,y+j))){ok=false;break}if(ok)found={x,y};}
 if(!found){throw new Error('Немає місця для нового села')}p.expansion=found;
 }
 let {x,y}=p.expansion;village={x,y,zone:new Set(),roads:new Set(),fields:new Set(),buildings:[]};
 for(let j=0;j<25;j++)for(let i=0;i<33;i++){let k=key(x+i,y+j);village.zone.add(k);if(i%8===0||i%8===1||j%8===0||j%8===1)village.roads.add(k)}
 function house(i,j,label,furniture){let X=x+i,Y=y+j;let b={label,home:[X+1,Y+1],other:[X+2,Y+1],door:[X+1,Y+3]};village.buildings.push(b);if(!p.expansionBuilt){for(let a=0;a<4;a++)for(let z=0;z<3;z++){let k=key(X+a,Y+z);p.parts[k]={floor:'floor',roof:'roof',village:true};if(z===0)edges[edgeKey(X+a,Y+z,0)]='wall';if(z===2)edges[edgeKey(X+a,Y+z,180)]=a===1?'door':'wall';if(a===0)edges[edgeKey(X+a,Y+z,270)]='wall';if(a===3)edges[edgeKey(X+a,Y+z,90)]='wall'}p.parts[key(X,Y)].furniture=furniture;p.parts[key(X+3,Y)].furniture='chest';}return b}
 let homes=[];for(let i=0;i<10;i++)homes.push(house(3+(i%4)*8,3+Math.floor(i/4)*8,'Житло','bed'));
 let forge=house(19,19,'Кузня','oven'), inn=house(27,19,'Таверна','table');
 for(let j=12;j<16;j++)for(let i=19;i<24;i++)village.fields.add(key(x+i,y+j));
 if(!p.expansionBuilt){for(let [id,a] of Object.entries(p.animals))if(village.zone.has(key(a.x,a.y)))delete p.animals[id];p.npcs=roles.map((role,i)=>{let h=homes[Math.floor(i/2)],home=i%2?h.other:h.home;let work=role==='Коваль'?forge.home:role==='Трактирник'?inn.home:role==='Фермер'?[x+19+i-2,y+13]:role==='Пастух'?[x+25+i-5,y+15]:role==='Лісоруб'?[x+2,y+3+i]:[x+8+(i%4),y+8+Math.floor(i/4)];return {id:i,name:role+' '+(i+1),role,x:home[0],y:home[1],home,work,color:['#a85442','#d0ad46','#557ab0','#8561a0','#58835c'][i%5]}});p.expansionBuilt=true;}
 villagers=p.npcs;p.minutes??=480;p.day??=1;scanRooms();save();$('village').title='Село: '+x+', '+y;$('village').onclick=()=>go(x+8,y+8);
}
function path(sx,sy,tx,ty,blocked,limit=6500){let start=key(sx,sy),goal=key(tx,ty),open=[{x:sx,y:sy,g:0,f:0}],cost=new Map([[start,0]]),prev=new Map();while(open.length&&limit--){open.sort((a,b)=>b.f-a.f);let n=open.pop(),k=key(n.x,n.y);if(n.g!==cost.get(k))continue;if(k===goal){let out=[];while(k!==start){out.push(k.split(',').map(Number));k=prev.get(k)}return out.reverse()}for(let [dx,dy] of dirs){let x=n.x+dx,y=n.y+dy,z=key(x,y),v=n.g+1;if(blocked(x,y,n.x,n.y)||edgeBlocked(n.x,n.y,x,y)||v>=(cost.get(z)??Infinity))continue;cost.set(z,v);prev.set(z,k);open.push({x,y,g:v,f:v+Math.abs(x-tx)+Math.abs(y-ty)})}}return null}
function blocked(x,y){return (solid(x,y)&&!p.houses[key(x,y)])||!!sheep(x,y)||villagers.some(n=>n.x===x&&n.y===y)}
function go(x,y,action=null){route=[];pending=null;let targets=action?dirs.map(([a,b])=>[x+a,y+b]):[[x,y]],best=null;for(let [a,b] of targets){if(blocked(a,b)&&!(a===p.x&&b===p.y))continue;let r=path(p.x,p.y,a,b,blocked);if(r&&(!best||r.length<best.length))best=r}if(!best)return msg('Немає доступного маршруту');route=best;pending=action;if(!route.length&&pending){let f=pending;pending=null;f()}}
function drawVillage(){for(let n of villagers){if(roofVisible(key(n.x,n.y)))continue;let X=Math.round((n.x-camera.x+5)*32),Y=Math.round((n.y-camera.y+5)*32);if(X<-32||Y<-32||X>320||Y>320)continue;paint('player',X,Y);rect(X+10,Y+11,12,7,n.color)} }
function overlay(){if(route.length){let [x,y]=route[route.length-1];g.strokeStyle='#fff2a0';g.strokeRect((x-camera.x+5)*32+5,(y-camera.y+5)*32+5,22,22)}let h=p.minutes/60;if(h<6||h>=20)rect(0,0,320,320,'rgba(17,29,70,.43)')}
function dialogue(n){talking=n;route=[];pending=null;$('dialogue').hidden=false;$('speaker').textContent=n.name;$('speech').textContent='Вітаю! Чим можу допомогти?';$('answers').replaceChildren();for(let [a,b] of [['Чим займаєшся?','Моя професія: '+(n.role||n.name).toLowerCase()+'. Щодня працюю в селі.'],['Де ми?','Це тестове село BlockWorld.']])add($('answers'),a,()=>{$('speech').textContent=b});add($('answers'),'До зустрічі',()=>{talking=null;$('dialogue').hidden=true})}
function clock(){let h=Math.floor(p.minutes/60),m=p.minutes%60;$('clock').textContent='День '+p.day+' • '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');}
// Independent schedules and dispersed, reserved evening destinations.
function npcTarget(n){
 const offset=(n.id*7)%30, m=p.minutes;
 if(m<480+offset||m>=1260+offset)return n.home;
 if(m<1080+offset)return n.work;
 const slot=Math.floor((m-1080-offset)/45);
 const roads=[...village.roads].map(k=>k.split(',').map(Number)).filter(([x,y])=>!solid(x,y)&&!p.parts[key(x,y)]?.floor);
 const start=(n.id*17+slot*31+p.day*13)%roads.length;
 for(let i=0;i<roads.length;i++){let t=roads[(start+i)%roads.length];if(!villagers.some(o=>o!==n&&o.leisure&&key(...o.leisure)===key(...t)))return t;}
 return n.home;
}
function npcTick(){
 if(document.hidden)return;p.minutes+=5;if(p.minutes>=1440){p.minutes=0;p.day++}clock();
 for(let n of villagers){
  if(n===talking)continue;
  let offset=(n.id*7)%30, evening=p.minutes>=1080+offset&&p.minutes<1260+offset;
  let phase=p.day+':'+Math.floor((p.minutes-1080-offset)/45);
  if(evening){if(n.leisurePhase!==phase||!n.leisure){n.leisure=npcTarget(n);n.leisurePhase=phase;}}else{delete n.leisure;delete n.leisurePhase;}
  let target=evening?n.leisure:npcTarget(n);
  const blocked=(x,y)=>solid(x,y)||!!sheep(x,y)||villagers.some(o=>o!==n&&o.x===x&&o.y===y)||(x===p.x&&y===p.y);
  if(n.x===target[0]&&n.y===target[1])continue;
  if(!active.has(chunk(n.x,n.y))&&!active.has(chunk(...target))){if(!blocked(...target))[n.x,n.y]=target;continue;}
  if(blocked(...target))continue;
  let r=path(n.x,n.y,...target,blocked,600);if(r?.length)[n.x,n.y]=r[0];
 }save();
}
c.addEventListener('click',e=>{let b=c.getBoundingClientRect(),X=(e.clientX-b.left)*320/b.width,Y=(e.clientY-b.top)*320/b.height;if(selected==='remove'){preview=[Math.floor(X/32+camera.x-5),Math.floor(Y/32+camera.y-5)];refreshPlacement();return}if(selected&&!p.room){preview=[Math.floor(X/32+camera.x-5),Math.floor(Y/32+camera.y-5)];refreshPlacement();return}if(p.room){let x=Math.floor(((X-160)/26+(Y-85)/14)/2),y=Math.floor(((Y-85)/14-(X-160)/26)/2);if(x>=0&&x<5&&y>=0&&y<5){let r=path(p.rx,p.ry,x,y,(a,b)=>a<0||b<0||a>4||b>4||!!room()[key(a,b)],100);if(r)for(let [a,b] of r)move(a-p.rx,b-p.ry)}return}let x=Math.floor(X/32+camera.x-5),y=Math.floor(Y/32+camera.y-5),k=key(x,y),n=villagers.find(n=>n.x===x&&n.y===y&&!roofVisible(key(x,y))),a=sheep(x,y);if(n)return go(x,y,()=>{if(Math.abs(n.x-p.x)+Math.abs(n.y-p.y)<=1)dialogue(n);else msg('Житель відійшов')});if(a)return go(x,y,()=>{if(p.animals[a.id]&&Math.abs(a.x-p.x)+Math.abs(a.y-p.y)<=1){delete p.animals[a.id];motion.delete(a.id);indexAnimals();p.inv.wool+=2;p.inv.raw+=2;tick();msg('+2 вовни, +2 баранини')}else msg('Вівця відійшла')});if(p.parts[k]?.furniture){let t=p.parts[k].furniture;return go(x,y,()=>{if(t==='oven')cookOutside();else if(t==='bed')sleepOutside();else msg(names[t])})}if(p.houses[k])return go(x,y);if(!p.removed[k]&&(tile(x,y)===1||tile(x,y)===2))return go(x,y,()=>collect(tile(x,y)));go(x,y)});
setInterval(()=>{if(p.room||talking||document.hidden)return;if(route.length){let [x,y]=route.shift();if(blocked(x,y)||edgeBlocked(p.x,p.y,x,y)){route=[];pending=null;return msg('Шлях перекрито. Натисни ще раз')}move(x-p.x,y-p.y)}if(!route.length&&pending){let f=pending;pending=null;f()}},240);
setInterval(npcTick,1000);

var edges=p.edges||{}, roomMap=new Map(); p.edges=edges;
function edgeKey(x,y,r){r=((r%360)+360)%360;return r===0?key(x,y)+':H':r===90?key(x+1,y)+':V':r===180?key(x,y+1)+':H':key(x,y)+':V'}
function edgeBetween(x,y,a,b){return edgeKey(x,y,a>x?90:a<x?270:b>y?180:0)}
function edgeBlocked(x,y,a,b){let e=edges[edgeBetween(x,y,a,b)];return !!e&&e!=='door'}
for(let [k,a] of Object.entries(p.parts)){if(a.wall){let [x,y]=k.split(',').map(Number),e=edgeKey(x,y,a.wallRotation||0);if(!edges[e])edges[e]=a.wall;else p.inv[a.wall]++;delete a.wall;delete a.wallRotation}}
function scanRooms(){roomMap=new Map();let seen=new Set(),id=0;for(let [k,a] of Object.entries(p.parts)){if(!a.floor||seen.has(k))continue;let q=[k],closed=true;seen.add(k);for(let i=0;i<q.length;i++){let [x,y]=q[i].split(',').map(Number);for(let [dx,dy] of dirs){let X=x+dx,Y=y+dy,z=key(X,Y);if(edges[edgeBetween(x,y,X,Y)])continue;if(!p.parts[z]?.floor){closed=false;continue}if(!seen.has(z)){seen.add(z);q.push(z)}}}if(closed){id++;for(let z of q)roomMap.set(z,id)}}}
scanRooms();
initVillage(); activate(); clock();
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>move(...b.dataset.m.split(',').map(Number)));$('save').onclick=()=>msg(save()?'Світ збережено':'Збереження недоступне');document.addEventListener('keydown',e=>{let d={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(d){e.preventDefault();route=[];move(...d)}});draw();

let lastFrame=0;function frame(now){let dt=Math.min(50,now-lastFrame||16);lastFrame=now;if(!p.room&&!document.hidden){let q=1-Math.exp(-dt/65);camera.x+=(p.x-camera.x)*q;camera.y+=(p.y-camera.y)*q;world()}requestAnimationFrame(frame)}requestAnimationFrame(frame);setInterval(animalTick,1100);


let panels=['bag','recipes','tools','settings'];function closePanels(){for(let id of panels)$(id).hidden=true}function togglePanel(id){let was=$(id).hidden;closePanels();$(id).hidden=!was;route=[];pending=null;if(id==='bag'&&was){$('itemMenu').hidden=true;renderBag()}}document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>togglePanel(b.dataset.panel));document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closePanels);$('closeDialogue').onclick=()=>{talking=null;$('dialogue').hidden=true};$('village').addEventListener('click',closePanels);

function layer(t){return t==='floor'||t==='roof'?t:['wall','stonewall','door','window'].includes(t)?'wall':'furniture'}
function validPart(){if(!selected||!preview)return false;let [x,y]=preview,k=key(x,y),a=p.parts[k]||{},l=layer(selected),t=tile(x,y);if(village?.zone.has(k))return false;if(selected==='remove')return !!(edges[edgeKey(x,y,rotation)]||a.roof||a.furniture||a.floor);if(!p.inv[selected]||t===3||villageBuilding(x,y)||p.houses[k]||((t===1||t===2)&&!p.removed[k]))return false;if(l==='floor')return !a.floor;if(!a.floor)return false;if(l==='wall')return !edges[edgeKey(x,y,rotation)];if(l==='furniture')return !a.furniture&&!(x===p.x&&y===p.y)&&!sheep(x,y)&&!villagers.some(n=>n.x===x&&n.y===y);return !a.roof}
function rotated(X,Y,r,fn){g.save();g.translate(X+16,Y+16);g.rotate(r*Math.PI/180);g.translate(-16,-16);fn();g.restore()}
function wallPalette(t){return t==='stonewall'?['#51595b','#a5aeaa']:['#65452e','#b58a58']}
function edgeSprite(t,X,Y,vertical){g.save();g.translate(X,Y);if(vertical)g.rotate(Math.PI/2);let [dark,light]=wallPalette(t);rect(0,-3,32,6,dark);rect(0,-2,32,4,light);if(t==='door'){rect(4,-3,24,6,'#68482e');rect(6,-2,20,4,'#d0a16a');rect(23,0,2,2,'#f6d37d');rect(4,-4,2,8,dark);rect(26,-4,2,8,dark)}else if(t==='window'){rect(6,-2,20,4,'#8cc6d5');rect(15,-2,2,4,dark)}else{for(let i=8;i<32;i+=8)rect(i,1,1,2,dark)}g.restore()}
function drawWall(t,X,Y,r){let v=r===90||r===270;edgeSprite(t,X+(r===90?32:0),Y+(r===180?32:0),v)}
function roofVisible(k){return p.parts[k]?.roof&&(!roomMap.has(k)||roomMap.get(k)!==roomMap.get(here()))}
function drawStructures(bx,by){let joints=new Map();const xy=(x,y)=>[Math.round((x-camera.x+5)*32),Math.round((y-camera.y+5)*32)];for(let y=by-7;y<=by+7;y++)for(let x=bx-7;x<=bx+7;x++){for(let v of [false,true]){let t=edges[key(x,y)+(v?':V':':H')];if(!t)continue;let [X,Y]=xy(x,y);edgeSprite(t,X,Y,v);for(let [a,b] of [[x,y],[x+(v?0:1),y+(v?1:0)]]){let k=key(a,b),j=joints.get(k)||[];j.push(t);joints.set(k,j)}}}for(let [k,types] of joints){if(types.length<2)continue;let [X,Y]=xy(...k.split(',').map(Number)),[dark,light]=wallPalette(types.includes('stonewall')?'stonewall':'wall');rect(X-3,Y-3,6,6,dark);rect(X-2,Y-2,4,4,light)}for(let y=by-6;y<=by+6;y++)for(let x=bx-6;x<=bx+6;x++){let k=key(x,y);if(!roofVisible(k))continue;let [X,Y]=xy(x,y);rect(X,Y,32,32,'#a4523d');for(let i=0;i<32;i+=8){rect(X,Y+i,32,2,'#763d31');rect(X,Y+i+2,32,1,'#c77a52')}if(!roofVisible(key(x,y-1)))rect(X,Y,32,3,'#d08a60');if(!roofVisible(key(x,y+1)))rect(X,Y+29,32,3,'#713d30');if(!roofVisible(key(x-1,y)))rect(X,Y,3,32,'#713d30');if(!roofVisible(key(x+1,y)))rect(X+29,Y,3,32,'#713d30')}}
function drawFurniture(t,X,Y,r){rotated(X,Y,r,()=>{let X=0,Y=0;rect(X+5,Y+5,22,23,t==='oven'?'#69777a':'#92643d');if(t==='bed'){rect(X+7,Y+7,18,7,'#f4e5c9');rect(X+7,Y+15,18,12,'#b34f49')}else if(t==='oven'){rect(X+10,Y+15,12,10,'#272c2b');rect(X+13,Y+19,6,6,'#ed9d39')}else{rect(X+5,Y+5,22,8,'#c59a60');if(t==='chest')rect(X+14,Y+16,4,4,'#efc75d')}})}
function rotatable(t){return !!t&&t!=='floor'&&t!=='roof'}
function drawPart(k,X,Y){let a=p.parts[k]||{},[x,y]=k.split(',').map(Number);if(a.floor){rect(X,Y,32,32,'#bc925e');for(let i=0;i<32;i+=8){rect(X,Y+i,32,1,'#88623e');rect(X+((i%16)?10:22),Y+i,1,8,'#967047')}}if(a.furniture)drawFurniture(a.furniture,X,Y,a.furnitureRotation??0);}
function drawPreview(){if(!selected||!preview)return;let [x,y]=preview,X=(x-camera.x+5)*32,Y=(y-camera.y+5)*32,ok=validPart();rect(X,Y,32,32,ok?'rgba(60,240,100,.45)':'rgba(255,55,55,.5)');if(selected!=='remove'&&rotatable(selected)){g.save();g.globalAlpha=.75;if(layer(selected)==='wall')drawWall(selected,X,Y,rotation);else drawFurniture(selected,X,Y,rotation);g.restore()}g.strokeStyle=ok?'#91ff9e':'#ff6666';g.lineWidth=2;g.strokeRect(X+1,Y+1,30,30);g.lineWidth=1}
function refreshPlacement(){$('placement').hidden=!selected;$('placementLabel').textContent=selected?(selected==='remove'?'Демонтаж':names[selected]+' ×'+p.inv[selected])+(preview?(validPart()?' • Можна':' • Зайнято'):''):'';$('confirmPart').disabled=!validPart();$('rotatePart').hidden=!rotatable(selected);$('rotatePart').textContent='↻ '+rotation+'°'}
function cancelPart(){selected=null;preview=null;rotation=0;refreshPlacement()}
function renderBag(){let el=$('inventory');el.replaceChildren();for(let [k,n] of Object.entries(names)){if(!p.inv[k])continue;let b=document.createElement('button');b.className='slot';b.title=n;b.textContent=n.split(' ')[0]+' '+p.inv[k];b.onclick=()=>{ $('itemMenu').hidden=false;$('itemName').textContent=n+' ×'+p.inv[k];$('useItem').hidden=!(k==='food'||k in parts||['bed','oven','table','chest'].includes(k));$('useItem').textContent=k==='food'?'Їсти':'Розмістити';$('useItem').onclick=()=>{if(k==='food'){eat();return}if(p.room){if(k in parts)return msg('Вийди надвір');place(k);return}selected=k;preview=null;rotation=0;closePanels();route=[];pending=null;refreshPlacement()}};el.append(b)}while(el.children.length<20){let b=document.createElement('span');b.className='slot empty';el.append(b)}}
function nearFurniture(t){return nearby.some(([dx,dy])=>p.parts[key(p.x+dx,p.y+dy)]?.furniture===t)}
function cookOutside(){if(!nearFurniture('oven'))return msg('Підійди до печі');if(!pay({raw:1,wood:1}))return msg('Потрібні баранина та дерево');p.inv.food++;msg('Баранина готова')}
function sleepOutside(){if(!nearFurniture('bed'))return msg('Підійди до ліжка');p.hp=Math.min(100,p.hp+20);msg('Ти відпочив')}
for(let [t,cost] of Object.entries({floor:{wood:2},wall:{wood:3},stonewall:{stone:4},door:{wood:4},window:{wood:2,stone:1},roof:{wood:3}}))add($('craft'),names[t]+' ('+Object.entries(cost).map(([k,n])=>n+' '+names[k]).join(' + ')+')',()=>{if(!pay(cost))return msg('Не вистачає ресурсів');p.inv[t]++;msg('Створено: '+names[t])});
$('confirmPart').onclick=()=>{if(!validPart())return refreshPlacement();let [x,y]=preview,k=key(x,y),a=(p.parts[k]??={}),e=edgeKey(x,y,rotation);if(selected==='remove'){let t=edges[e];if(t)delete edges[e];else for(let l of ['roof','furniture','floor'])if(a[l]){t=a[l];delete a[l];break}if(t)p.inv[t]++;}else{let l=layer(selected);if(l==='wall')edges[e]=selected;else{a[l]=selected;if(rotatable(selected))a[l+'Rotation']=rotation}p.inv[selected]--;}scanRooms();cancelPart();msg('Готово')};$('cancelPart').onclick=cancelPart;
document.querySelectorAll('[data-panel]').forEach(b=>b.addEventListener('click',cancelPart));

$('rotatePart').onclick=()=>{rotation=(rotation+90)%360;refreshPlacement()};$('closeItem').onclick=()=>{$('itemMenu').hidden=true};