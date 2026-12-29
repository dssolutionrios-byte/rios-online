const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto"),WebSocket=require("ws");
const PORT=process.env.PORT||3000,ROOT=path.join(__dirname,"public"),DATA_DIR=process.env.DATA_DIR||__dirname,DB=path.join(DATA_DIR,"data.json");
fs.mkdirSync(DATA_DIR,{recursive:true});
const W={width:70,height:46},accounts=new Map(),players=new Map(),sessions=new Map(),sockets=new Map();
const classes={
 knight:{label:"Cavaleiro",hp:150,attack:17,defense:8,mana:35,color:"#e8c46b",hair:"#6a3825",outfit:"#b5bac4",accent:"#8b3e36",weapon:"Espada",spells:["Golpe pesado","Investida","Grito de guerra"]},
 mage:{label:"Mago",hp:85,attack:12,defense:3,mana:130,color:"#9c8bff",hair:"#d9d9ee",outfit:"#6653a4",accent:"#4ad1d0",weapon:"Cajado",spells:["Bola de fogo","Raio arcano","Cura"]},
 paladin:{label:"Paladino",hp:110,attack:15,defense:5,mana:80,color:"#80d7d1",hair:"#d7b56d",outfit:"#438d91",accent:"#e7e2cc",weapon:"Arco",spells:["Flecha sagrada","Chuva de flechas","Luz"]},
 druid:{label:"Druida",hp:105,attack:11,defense:5,mana:115,color:"#9bd77b",hair:"#754b35",outfit:"#527d49",accent:"#d3b66d",weapon:"Cajado natural",spells:["Espinhos","Raízes","Cura da natureza"]},
 berserker:{label:"Bárbaro",hp:145,attack:20,defense:4,mana:45,color:"#e58b65",hair:"#8b4b2b",outfit:"#8d493b",accent:"#e5bd7a",weapon:"Machado",spells:["Fúria","Golpe sísmico","Brado"]},
 assassin:{label:"Assassino",hp:95,attack:19,defense:3,mana:70,color:"#b6a0d8",hair:"#292b3b",outfit:"#44465d",accent:"#b94d6b",weapon:"Adagas",spells:["Lâmina sombria","Passo veloz","Veneno"]},
 monk:{label:"Monge",hp:120,attack:14,defense:6,mana:90,color:"#e8d18a",hair:"#4b3328",outfit:"#bd8c4f",accent:"#f1dfad",weapon:"Punhos",spells:["Palma espiritual","Meditação","Onda de chi"]},
 necromancer:{label:"Necromante",hp:90,attack:14,defense:3,mana:140,color:"#9a8bd1",hair:"#302b46",outfit:"#51405f",accent:"#72b18c",weapon:"Cajado profano",spells:["Dreno vital","Maldição","Ressurgir"]}
};
const items=[
{id:"sword",name:"Espada de ferro",slot:"weapon",bonus:5,desc:"+5 ataque",icon:"⚔"},
{id:"robe",name:"Manto arcano",slot:"armor",bonus:3,desc:"+3 defesa",icon:"🥋"},
{id:"amulet",name:"Amuleto antigo",slot:"amulet",bonus:15,desc:"+15 mana",icon:"🔮"},
{id:"helmet",name:"Elmo de aço",slot:"helmet",bonus:2,desc:"+2 defesa",icon:"⛑"},
{id:"shield",name:"Escudo de guarda",slot:"shield",bonus:3,desc:"+3 defesa",icon:"🛡"},
{id:"potion",name:"Poção de vida",slot:"consumable",bonus:45,desc:"Recupera 45 HP",icon:"🧪"}
];
let db={users:{},characters:{}};
try{if(fs.existsSync(DB))db=JSON.parse(fs.readFileSync(DB,"utf8"));}catch(e){console.error("Banco local inválido; iniciando vazio.");}
const guilds=new Map();
for(const [username,character] of Object.entries(db.characters||{})){if(character.guild)guilds.set(character.guild,username);}
function save(){const tmp=DB+".tmp";fs.writeFileSync(tmp,JSON.stringify(db,null,2));fs.renameSync(tmp,DB);}
function hash(pass,salt){return crypto.scryptSync(pass,salt,64).toString("hex")}
function safe(s,n=16){return String(s||"").replace(/[<>]/g,"").trim().slice(0,n)}
function send(ws,o){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(o))}
function charFor(user){return db.characters[user]||null}
function publicPlayer(p){return {id:p.id,name:p.name,classId:p.classId,className:classes[p.classId].label,x:p.x,y:p.y,hp:p.hp,maxHp:p.maxHp,mana:p.mana,maxMana:p.maxMana,level:p.level,look:p.look,equipment:p.equipment,dir:p.dir}}
function worldPacket(){return {type:"world",world:W,players:[...players.values()].map(publicPlayer),monsters:[...monsters.values()]}}
function broadcast(){const packet=JSON.stringify(worldPacket());for(const ws of sockets.values())if(ws.readyState===WebSocket.OPEN)ws.send(packet)}
const monsterDefs={
 slime:{name:"Slime",hp:35,attack:5,xp:12,color:"#82d66c",speed:.045,aggro:4},
 wolf:{name:"Lobo",hp:55,attack:9,xp:22,color:"#aab6c4",speed:.075,aggro:6},
 orc:{name:"Orc",hp:95,attack:14,xp:42,color:"#74a65a",speed:.055,aggro:7},
 skeleton:{name:"Esqueleto",hp:75,attack:12,xp:35,color:"#ded9c5",speed:.06,aggro:6},
 dragon:{name:"Draco",hp:260,attack:25,xp:160,color:"#c65b45",speed:.035,aggro:9}
};
let monsters=new Map(),monsterSeq=0;
function spawn(type,x,y){const d=monsterDefs[type];const id="m"+(++monsterSeq);monsters.set(id,{id,type,name:d.name,x,y,hp:d.hp,maxHp:d.hp,attack:d.attack,color:d.color,xp:d.xp,homeX:x,homeY:y,respawn:0})}
function seed(){if(monsters.size)return;for(let i=0;i<18;i++)spawn("slime",8+Math.random()*48,6+Math.random()*34);for(let i=0;i<8;i++)spawn("wolf",8+Math.random()*48,6+Math.random()*34);for(let i=0;i<6;i++)spawn("orc",35+Math.random()*28,5+Math.random()*35);for(let i=0;i<5;i++)spawn("skeleton",3+Math.random()*22,25+Math.random()*17);spawn("dragon",61,36)}
seed();
function stats(p){const c=classes[p.classId],eq=p.equipment||{};let attack=c.attack,defense=c.defense,maxMana=c.mana;for(const id of Object.values(eq)){const it=items.find(x=>x.id===id);if(it){if(it.slot==="weapon")attack+=it.bonus;if(it.slot==="armor"||it.slot==="helmet"||it.slot==="shield")defense+=it.bonus;if(it.slot==="amulet")maxMana+=it.bonus}}return {attack,defense,maxMana}}
function levelUp(p){let need=p.level*100;while(p.xp>=need){p.xp-=need;p.level++;p.maxHp+=12;p.maxMana+=8;p.hp=p.maxHp;p.mana=p.maxMana;need=p.level*100}}
function spawnPlayer(user,ws){const c=charFor(user);const id=user;const p={id,name:c.name,classId:c.classId,x:31+Math.random()*4,y:21+Math.random()*3,hp:c.hp,maxHp:c.maxHp,mana:c.mana,maxMana:c.maxMana,level:c.level,xp:c.xp,look:c.look,dir:"down",equipment:c.equipment,inventory:c.inventory,lastAttack:0,lastSpell:0,guild:c.guild||"",quests:c.quests||{slimes:0},ws};players.set(id,p);sockets.set(id,ws);return p}
function persist(p){const c=db.characters[p.id];if(!c)return;Object.assign(c,{level:p.level,xp:p.xp,hp:p.hp,maxHp:p.maxHp,mana:p.mana,maxMana:p.maxMana,equipment:p.equipment,inventory:p.inventory});save()}
function nearestMonster(p){let best=null,dist=999;for(const m of monsters.values()){if(m.hp<=0)continue;const d=Math.hypot(m.x-p.x,m.y-p.y);if(d<dist){dist=d;best=m}}return {m:best,d:dist}}
function attack(p){const now=Date.now();if(now-p.lastAttack<650)return;p.lastAttack=now;const {m,d}=nearestMonster(p);if(!m||d>2.1){send(p.ws,{type:"notice",text:"Chegue mais perto de um monstro para atacar."});return}const damage=stats(p).attack+Math.floor(Math.random()*5);m.hp-=damage;send(p.ws,{type:"notice",text:`Você acertou ${m.name} por ${damage} de dano!`});if(m.hp<=0){p.xp+=m.xp;if(m.type==="slime")p.quests.slimes=(p.quests.slimes||0)+1;levelUp(p);send(p.ws,{type:"notice",text:`${m.name} derrotado! +${m.xp} XP. Missão: ${p.quests.slimes||0}/5 slimes.`});m.respawn=Date.now()+12000;persist(p)}}
function cast(p,n){const now=Date.now();if(now-p.lastSpell<1000)return;p.lastSpell=now;const spells=classes[p.classId].spells;if(n<1||n>3)return;const cost=[12,22,18][n-1];if(p.mana<cost){send(p.ws,{type:"notice",text:"Mana insuficiente."});return}p.mana-=cost;
 if((p.classId==="mage"&&n===3)||(p.classId==="druid"&&n===3)){const heal=p.classId==="mage"?30:38;p.hp=Math.min(p.maxHp,p.hp+heal);send(p.ws,{type:"notice",text:`${spells[n-1]}: +${heal} HP.`})}
 else {const {m,d}=nearestMonster(p);if(!m||d>4){p.mana+=cost;send(p.ws,{type:"notice",text:"Nenhum monstro ao alcance da magia."});return}const damage=stats(p).attack*(n===1?2:1.5)+Math.floor(Math.random()*12);m.hp-=Math.floor(damage);send(p.ws,{type:"notice",text:`${spells[n-1]} causou ${Math.floor(damage)} de dano em ${m.name}!`});if(m.hp<=0){p.xp+=m.xp;if(m.type==="slime")p.quests.slimes=(p.quests.slimes||0)+1;levelUp(p);m.respawn=Date.now()+12000;send(p.ws,{type:"notice",text:`${m.name} derrotado! +${m.xp} XP. Missão: ${p.quests.slimes||0}/5 slimes.`});persist(p)}}}
function handle(ws,msg){const user=sessions.get(ws);if(msg.type==="register"||msg.type==="login"){
 const username=safe(msg.username,20).toLowerCase(),pass=String(msg.password||"");if(!/^[a-z0-9_]{3,20}$/.test(username)||pass.length<6){send(ws,{type:"authError",text:"Use usuário de 3–20 letras/números/_ e senha de pelo menos 6 caracteres."});return}
 if(msg.type==="register"){if(db.users[username]){send(ws,{type:"authError",text:"Esse usuário já existe."});return}const salt=crypto.randomBytes(16).toString("hex");db.users[username]={salt,hash:hash(pass,salt)};save()}
 else {const u=db.users[username];if(!u||hash(pass,u.salt)!==u.hash){send(ws,{type:"authError",text:"Usuário ou senha incorretos."});return}}
 sessions.set(ws,username);send(ws,{type:"authenticated",username,hasCharacter:!!charFor(username)});return;
 }
 if(!user)return;
 if(msg.type==="createCharacter"){if(charFor(user)){send(ws,{type:"authError",text:"Você já tem um personagem."});return}const name=safe(msg.name,16),classId=msg.classId;if(name.length<2||!classes[classId]){send(ws,{type:"authError",text:"Escolha um nome e uma classe válida."});return}const c=classes[classId];db.characters[user]={name,classId,level:1,xp:0,hp:c.hp,maxHp:c.hp,mana:c.mana,maxMana:c.mana,look:{hair:safe(msg.look?.hair,24)||c.hair,skin:safe(msg.look?.skin,24)||"#e6b98f",outfit:safe(msg.look?.outfit,24)||c.outfit,accent:safe(msg.look?.accent,24)||c.accent,style:safe(msg.look?.style,16)||"short"},equipment:{},inventory:["potion","potion","sword","robe","amulet","helmet","shield"]};save();send(ws,{type:"characterCreated"});return}
 if(msg.type==="enter"){const c=charFor(user);if(!c){send(ws,{type:"needCharacter"});return}const p=spawnPlayer(user,ws);send(ws,{type:"entered",self:{...publicPlayer(p),xp:p.xp,inventory:p.inventory,equipment:p.equipment,stats:stats(p),spells:classes[p.classId].spells,quests:p.quests,guild:p.guild},items});broadcast();return}
 const p=players.get(user);if(!p)return;
 if(msg.type==="move"){p.x=Math.max(1,Math.min(W.width-2,p.x+Math.max(-.6,Math.min(.6,Number(msg.dx)||0))));p.y=Math.max(1,Math.min(W.height-2,p.y+Math.max(-.6,Math.min(.6,Number(msg.dy)||0))));if(msg.dir)p.dir=msg.dir}
 if(msg.type==="appearance"){const l=msg.look||{};p.look={...p.look,hair:safe(l.hair,24)||p.look.hair,skin:safe(l.skin,24)||p.look.skin,outfit:safe(l.outfit,24)||p.look.outfit,accent:safe(l.accent,24)||p.look.accent,style:safe(l.style,16)||p.look.style};db.characters[user].look=p.look;save();send(ws,{type:"notice",text:"Aparência atualizada!"})}
 if(msg.type==="attack")attack(p);
 if(msg.type==="spell")cast(p,Number(msg.n));
 if(msg.type==="guildCreate"){const name=safe(msg.name,20);if(name.length>=3){guilds.set(name,user);p.guild=name;db.characters[user].guild=name;save();send(ws,{type:"notice",text:"Guilda "+name+" criada!"})}}
 if(msg.type==="guildJoin"){const name=safe(msg.name,20);if(guilds.has(name)){p.guild=name;db.characters[user].guild=name;save();send(ws,{type:"notice",text:"Você entrou na guilda "+name+"."})}else send(ws,{type:"notice",text:"Guilda não encontrada neste servidor."})}
 if(msg.type==="pvp"){const target=players.get(String(msg.target||""));if(!target||target.id===p.id){send(ws,{type:"notice",text:"Escolha outro jogador online para desafiar."})}else if(Math.hypot(target.x-p.x,target.y-p.y)>2.2){send(ws,{type:"notice",text:"Chegue mais perto do jogador."})}else{const dmg=Math.max(1,stats(p).attack-stats(target).defense);target.hp-=dmg;send(ws,{type:"notice",text:"Você acertou "+target.name+" no duelo por "+dmg+"!"});send(target.ws,{type:"notice",text:p.name+" acertou você em um duelo por "+dmg+"!"});if(target.hp<=0){target.hp=target.maxHp;target.x=32;target.y=22;send(target.ws,{type:"notice",text:"Você perdeu o duelo e voltou à cidade."})}}}
 if(msg.type==="questClaim"){if((p.quests.slimes||0)>=5){p.quests.slimes-=5;p.xp+=75;levelUp(p);persist(p);send(ws,{type:"notice",text:"Missão concluída! Recompensa: 75 XP."})}else send(ws,{type:"notice",text:"Derrote 5 slimes para concluir a missão."})}
 if(msg.type==="chat"){const text=safe(msg.text,180);if(text){const packet={type:"chat",name:p.name,text};for(const client of sockets.values())send(client,packet)}}
 if(msg.type==="useItem"){const idx=Number(msg.index),id=p.inventory[idx],it=items.find(x=>x.id===id);if(!it)return;if(it.slot==="consumable"){p.hp=Math.min(p.maxHp,p.hp+it.bonus);p.inventory.splice(idx,1);send(ws,{type:"notice",text:"Poção utilizada."})}else{p.equipment[it.slot]=id;p.inventory.splice(idx,1);send(ws,{type:"notice",text:it.name+" equipado."})}persist(p);send(ws,{type:"selfUpdate",self:{...publicPlayer(p),xp:p.xp,inventory:p.inventory,equipment:p.equipment,stats:stats(p),spells:classes[p.classId].spells,quests:p.quests,guild:p.guild},items})}
 broadcast();
}
const server=http.createServer((req,res)=>{let url=decodeURIComponent((req.url||"/").split("?")[0]);if(url==="/")url="/index.html";const f=path.normalize(path.join(ROOT,url));if(!f.startsWith(ROOT)){res.writeHead(403);return res.end()}fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":({".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css"}[path.extname(f)]||"application/octet-stream")});res.end(b)})});
const wss=new WebSocket.Server({server});wss.on("connection",ws=>{ws.on("message",raw=>{try{handle(ws,JSON.parse(raw.toString()))}catch(e){console.error(e);send(ws,{type:"notice",text:"Ocorreu um erro ao processar a ação."})}});ws.on("close",()=>{const u=sessions.get(ws);if(u){const p=players.get(u);if(p)persist(p);players.delete(u);sockets.delete(u);sessions.delete(ws);broadcast()}})});
setInterval(()=>{const now=Date.now();for(const m of monsters.values()){if(m.hp<=0){if(m.respawn&&now>m.respawn){m.hp=m.maxHp;m.x=m.homeX;m.y=m.homeY;m.respawn=0}continue}let target=null,dist=999;for(const p of players.values()){const d=Math.hypot(p.x-m.x,p.y-m.y);if(d<dist){dist=d;target=p}}if(target&&dist<monsterDefs[m.type].aggro){if(dist>1.1){m.x+=(target.x-m.x)/dist*monsterDefs[m.type].speed;m.y+=(target.y-m.y)/dist*monsterDefs[m.type].speed}else if(now-(m.lastHit||0)>1500){m.lastHit=now;const dmg=Math.max(1,m.attack-stats(target).defense);target.hp-=dmg;send(target.ws,{type:"notice",text:`${m.name} acertou você por ${dmg}!`});if(target.hp<=0){target.hp=target.maxHp;target.mana=target.maxMana;target.x=32;target.y=22;send(target.ws,{type:"notice",text:"Você foi derrotado e voltou para a cidade."})}persist(target)}}}broadcast()},350);
server.listen(PORT,()=>console.log("Rios Online 0.3 em http://localhost:"+PORT));
