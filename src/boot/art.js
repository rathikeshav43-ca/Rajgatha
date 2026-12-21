// Original vector artwork. Period-inspired costumes, not authenticated likenesses.
const CAST={
 shivaji:{name:'Young Shivaji',role:'Young protagonist',kind:'child',cloth:'#f0d9aa',accent:'#b44929',head:'#e5a03e',skin:'#b97846',trim:'#e9b754'},
 jijabai:{name:'Rajmata Jijabai',role:'Royal household · mentor',kind:'royalWoman',cloth:'#743d4d',accent:'#356458',head:'#743d4d',skin:'#b8794c',trim:'#e7bc62'},
 captain:{name:'Fort captain',role:'Military training',kind:'captain',cloth:'#77523d',accent:'#b6492f',head:'#b35b32',skin:'#a96c43',trim:'#d9b36c'},
 stable:{role:'Stable keeper',kind:'worker',cloth:'#b7a17a',accent:'#79533a',head:'#b9a785',skin:'#a56b42'},
 head:{role:'Village head',kind:'elder',cloth:'#e2d3aa',accent:'#863e36',head:'#b96c40',skin:'#a76b43'},
 merchant:{role:'Grain merchant',kind:'merchant',cloth:'#849778',accent:'#caa15a',head:'#e0c296',skin:'#bb8651'},
 farmer:{role:'Farmer',kind:'worker',cloth:'#a1906c',accent:'#806345',head:'#e4cfad',skin:'#955d39'},
 widow:{role:'Village resident',kind:'woman',cloth:'#9e6555',accent:'#cc976a',head:'#9e6555',skin:'#b97d52'},
 healer:{role:'Herbalist',kind:'woman',cloth:'#4c785b',accent:'#d1ac65',head:'#4c785b',skin:'#a96d48'},
 scribe:{role:'Fort scribe',kind:'scribe',cloth:'#d8cbb1',accent:'#735d89',head:'#d6b78c',skin:'#be8555'},
 guard1:{role:'Fort guard',kind:'guard',cloth:'#c4b38e',accent:'#9c4430',head:'#ab693d',skin:'#a96d44'},
 guard2:{role:'Fort guard',kind:'guard',cloth:'#b7b8a0',accent:'#7e4633',head:'#c18143',skin:'#b77a4a'},
 villager:{role:'Potter',kind:'worker',cloth:'#d2b28b',accent:'#9b563d',head:'#d1b18a',skin:'#9e6840'},
 steward:{role:'Pune steward',kind:'elder',cloth:'#e0cda4',accent:'#40685d',head:'#c28543',skin:'#b57b49'},
 pmerchant:{role:'Market merchant',kind:'merchant',cloth:'#77908a',accent:'#b89154',head:'#d4b990',skin:'#ba8050'},
 pguard:{role:'Palace guard',kind:'guard',cloth:'#c6b592',accent:'#89433b',head:'#c18548',skin:'#9e653f'},
 pstable:{role:'Stable keeper',kind:'worker',cloth:'#b3a181',accent:'#796349',head:'#d0bc91',skin:'#a66e43'}
};
const ART_CACHE=new Map();
function actorArt(id,phase=0){const key=id+':'+phase;if(ART_CACHE.has(key))return ART_CACHE.get(key);const d=CAST[id]||CAST.villager, c=document.createElement('canvas');c.width=144;c.height=200;const g=c.getContext('2d');g.scale(1.44,1.25);const outline='#40302a', gold=d.trim||'#c2a06b', female=d.kind==='woman'||d.kind==='royalWoman', royal=d.kind==='royalWoman', kid=d.kind==='child', armed=id!=='shivaji'&&['guard','captain'].includes(d.kind), elderly=d.kind==='elder';
 const P=(points,fill,stroke=outline,w=1)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}};
 const E=(x,y,rx,ry,fill,stroke=null,w=1)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}};
 const L=(pts,color,w=1)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()};
 const role=castRole21(id),adult=id==='shivaji'&&!kid,seed=noise17([...id].reduce((a,c)=>a+c.charCodeAt(0),0),71),cloth=d.cloth, accent=d.accent, skin=d.skin;const swing=phase===1?4:phase===2?-4:0;g.translate(50,145);g.scale(kid?.91:role==='warrior'?1.08:role==='official'?.91:role==='worker'?.93:.97,kid?.94:role==='warrior'?1.02:1);g.translate(-50,-145);let grad=g.createLinearGradient(28,0,73,0);grad.addColorStop(0,'#362e2b55');grad.addColorStop(.45,'#fff3c515');grad.addColorStop(1,'#29221f55');
 // Feet and individually draped lower garments.
 E(39+swing,145,8,4,'#69462d',outline);E(60-swing,145,8,4,'#69462d',outline);
 if(female){P([[30,78],[70,78],[73,134],[61,143],[36,142],[24,134]],cloth);P([[48,85],[56,87],[53,140],[45,141]],accent);P([[25,132],[73,132],[72,139],[35,143],[25,138]],gold);for(let x of [32,40,49,58,66])L([[x,92],[x-3,128]],'#392c2b66',1.4);}
 else {P([[31,88],[50,91],[49,117],[44+swing,140],[32+swing,141],[28,113]],'#e6d9b5');P([[50,91],[68,88],[72,113],[67-swing,140],[54-swing,140],[49,116]],'#d0c29f');L([[36,102],[38+swing,134]],'#94856d');L([[61,101],[60-swing,134]],'#94856d');}
 // Torso: choli or side-fastening angarkha with layered hem and sash.
 P([[35,51],[64,51],[73,66],[67,92],[71,109],[56,115],[48,110],[37,114],[28,106],[34,91],[27,66]],cloth);
 P([[35,51],[64,51],[73,66],[67,92],[71,109],[56,115],[48,110],[37,114],[28,106],[34,91],[27,66]],grad,null);
 // Arms with cuff and articulated hands.
 for(const side of [-1,1]){let x=50+side*20, h=50+side*27;P([[x,58],[x+side*7,62],[h+side*2,82+swing*side],[h-side*5,85+swing*side],[x-side*2,72]],female?accent:cloth);P([[h+side*2,81+swing*side],[h+side*3,92+swing*side],[h-side*4,94+swing*side],[h-side*5,84+swing*side]],skin);L([[h-side*4,84+swing*side],[h+side*2,83+swing*side]],gold,2);if(royal)L([[h-side*4,88+swing*side],[h+side*2,87+swing*side]],gold,1.8);}
 if(female){P([[31,53],[43,57],[67,80],[63,103],[52,101],[54,85],[28,64]],accent);L([[31,53],[66,81],[62,101]],gold,3);L([[34,57],[62,81]],'#e9c989',.9);}
 else{L([[43,52],[60,65],[37,86]],accent,2);L([[45,54],[62,66],[39,86]],gold,.9);for(let y of [66,73,80])E(58-(y-66)*.65,y,1.2,1.2,gold);P([[30,85],[69,85],[69,94],[31,96]],accent);L([[31,87],[68,87]],gold,1.4);P([[56,91],[65,90],[68,114],[60,111]],accent);if(kid||d.kind==='merchant'){L([[30,106],[42,111],[49,108],[56,113],[69,107]],gold,2);}}
 if(d.kind==='captain'){P([[34,56],[44,51],[64,56],[66,83],[35,83]],'#827b6b');for(let y=60;y<82;y+=5)for(let x=39;x<65;x+=5)E(x,y,1.3,1.3,'#b3a48a');L([[35,84],[65,84]],gold,2);}
 if(armed){L([[76,137],[76,29]],'#765437',3.5);P([[76,13],[70,34],[82,34]],'#c0c1b3');L([[76,17],[76,31]],'#f5e7c3',1);E(25,83,11,14,'#624c3c',gold,1.5);E(25,83,4,5,'#b79c69',outline);}
 if(d.kind==='scribe'){P([[66,82],[81,85],[78,101],[63,97]],'#c6a874');L([[68,87],[77,89]],'#614e35');L([[67,92],[76,94]],'#614e35');}
 if(d.kind==='merchant'){E(74,98,7,10,'#b49564',outline);L([[69,91],[78,91]],'#715132',2);}
 // Neck, face, hair and headdress. Distinct silhouettes for age and status.
 P([[43,43],[58,43],[59,55],[50,60],[41,55]],skin);E(50,34,kid?13.4:adult?13.8:royal?13.5:elderly?12.4:13+seed*2.6,kid?15.6:adult?20.5:royal?19.5:elderly?20:18+seed*2,skin,outline,1.2);if(adult){P([[38,34],[41,43],[50,50],[60,43],[63,34],[61,44],[50,54],[39,44]],'#805537',null);}else if(role==='worker'){E(40,40,3,2,'#8f583d');E(60,40,3,2,'#8f583d');}E(35,35,3,5,skin,outline);E(65,35,3,5,skin,outline);P([[36,30],[36,23],[44,17],[58,17],[65,24],[64,34],[60,28],[55,24],[43,25],[39,31]],'#302623',null);
 if(female){P([[34,34],[30,23],[36,12],[48,8],[62,12],[70,23],[69,55],[63,60],[61,34],[58,23],[43,21],[38,34],[39,51],[31,58]],d.head);L([[32,53],[32,24],[40,14],[54,11],[65,17],[68,29],[67,53]],gold,2.3);E(50,29,2,2,'#922b26');E(36,40,2.7,3,gold);E(64,40,2.7,3,gold);if(royal){E(57,39,3,2.6,gold);E(58,40,1.2,1.2,'#fff2be');L([[35,15],[40,18],[45,14],[50,17],[55,13],[60,17],[64,16]],'#f1cb77',1.2);L([[43,53],[47,58],[53,59],[59,53]],gold,2.6);for(let x=44;x<=56;x+=3)E(x,56+(x===50?3:0),1.4,1.4,'#f1d89a');} }
 else{P([[31,27],[29,20],[34,12],[43,8],[51,10],[60,8],[69,14],[72,21],[67,29],[55,26],[42,28]],d.head);for(let i=0;i<4;i++)L([[33,16+i*3],[45,13+i*3],[58,15+i*2],[68,19+i*1.4]],i%2? '#ffffff42':'#553c2e66',1.4);L([[32,25],[44,24],[56,23],[68,25]],gold,kid?2.3:1.2);if(kid){P([[51,10],[54,3],[60,8],[59,14]],gold);E(54,19,2.3,2.3,'#f3dc96');L([[48,29],[50,31],[52,29]],'#b84632',1.7);}if(d.kind==='captain'||elderly){L([[42,40],[47,38],[50,40],[53,38],[59,40]],elderly?'#e4d4be':'#392923',2.6);if(elderly)L([[43,46],[49,49],[56,46]],'#e1d6bc',2.3);}}
 L([[40,32],[46,31]],'#392925',1.2);L([[54,31],[60,32]],'#392925',1.2);E(44,34,2,1.2,'#f0d5ad');E(57,34,2,1.2,'#f0d5ad');E(44,34,.9,1.1,'#2c2925');E(56,34,.9,1.1,'#2c2925');L([[50,34],[48,39],[51,39]],'#825239',.8);L([[46,44],[50,45],[54,43]],'#633a30',1);if(kid){E(58,40,3,1.5,'#d68d66');E(42,40,3,1.5,'#d68d66');}if(elderly){L([[40,37],[43,38]],'#80523b',.7);L([[57,37],[60,38]],'#80523b',.7);}if(adult){P([[37,38],[40,44],[45,47],[50,52],[55,47],[61,43],[63,38],[60,47],[50,56],[40,47]],'#322821',null);L([[40,40],[46,38],[50,40],[55,38],[60,40]],'#302621',2.4);L([[48,41],[52,41]],'#c59568',.8);L([[48,28],[50,30],[52,28]],'#a7422e',1.6);if(d.kind==='captain'&&d.role?.includes('Chhatrapati')){for(let i=0;i<7;i++)E(36+i*4.7,56+Math.sin(i/6*Math.PI)*4,1.6,1.6,'#e5d9ac');P([[57,12],[62,2],[65,10],[61,15]],'#e4cd8b');}}if(role==='official'){L([[33,61],[42,71],[65,80]],'#d2bd87',2.5);P([[67,83],[80,85],[79,96],[66,94]],'#b99b6b');}if(role==='merchant')E(75,96,6,8,'#a67e4b',outline);if(royal){for(let y=67;y<97;y+=9){for(let x=35;x<64;x+=10){E(x,y,1.3,1.3,gold);}}}
 ART_CACHE.set(key,c);return c;}
function portraitMarkup(id){return `<canvas class="character-portrait" data-character="${id}" width="144" height="160" aria-label="${CAST[id]?.name||CAST[id]?.role||'Character'} illustration"></canvas>`}
function paintPortraits(root=document){root.querySelectorAll('canvas[data-character]').forEach(c=>{let g=c.getContext('2d'),a=actorArt(c.dataset.character);g.clearRect(0,0,c.width,c.height);g.drawImage(a,27,0,90,105,0,0,c.width,c.height)})}
