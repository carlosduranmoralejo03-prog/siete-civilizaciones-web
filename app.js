
"use strict";

// =============================================
// LAS SIETE CIVILIZACIONES
// Simulación mensual: enero 2026 - diciembre 2125
// =============================================

const SAVE_KEY = "siete-civilizaciones-partida-v1";
const MAX_MONTH = 1199;

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const COLORS = [
  "#e8c36b", "#e87979", "#83a9e8", "#79d5b2",
  "#c59be8", "#f0a66c", "#80c9df"
];

const AGENTS = [
  { key:"monarchy", name:"Monarquía absoluta", title:"La Corona", description:"Autoridad concentrada en el monarca y reformas dirigidas desde la Corona.", priorities:[.58,.42,.55,.28,.45], tax:.27, spending:.52, market:.48, coordination:.72 },
  { key:"fascist", name:"Dictadura fascista", title:"El Estado", description:"Régimen autoritario ultranacionalista y corporativista.", priorities:[.62,.36,.43,.08,.30], tax:.30, spending:.48, market:.52, coordination:.82 },
  { key:"communist", name:"Dictadura comunista", title:"El Partido", description:"Partido único y planificación central con predominio de la propiedad estatal.", priorities:[.48,.76,.78,.12,.55], tax:.42, spending:.82, market:.18, coordination:.90 },
  { key:"athens", name:"Democracia ateniense", title:"La Asamblea", description:"Democracia directa adaptada a una ciudadanía universal moderna.", priorities:[.54,.66,.68,.82,.56], tax:.34, spending:.68, market:.52, coordination:.58 },
  { key:"anarchy", name:"Anarquía federativa", title:"Las comunidades", description:"Cooperación voluntaria, ayuda mutua y federaciones sin Estado central coercitivo.", priorities:[.50,.68,.60,.88,.68], tax:.18, spending:.42, market:.58, coordination:.36 },
  { key:"capitalism", name:"Capitalismo", title:"El gobierno y el mercado", description:"Propiedad privada, competencia y mercados con regulación e instituciones públicas.", priorities:[.78,.42,.48,.68,.45], tax:.24, spending:.45, market:.82, coordination:.56 },
  { key:"neoliberal", name:"Neoliberalismo", title:"El gobierno liberalizador", description:"Mercados abiertos, liberalización y menor provisión económica directa del Estado.", priorities:[.82,.30,.36,.70,.42], tax:.17, spending:.32, market:.92, coordination:.48 }
];

const DOCTRINES = {
  monarchy:{name:"Defensa centralizada",focus:"Coordinación central y protección territorial",budget:3.2,land:1.12,air:.88,sea:.90,defense:1.12,research:.85},
  fascist:{name:"Industria estatal militar",focus:"Industria y capacidad de movilización",budget:4.8,land:1.15,air:1.08,sea:.92,defense:.92,research:.95},
  communist:{name:"Planificación defensiva",focus:"Producción coordinada y protección colectiva",budget:4.2,land:1,air:.95,sea:.90,defense:1.18,research:.96},
  athens:{name:"Defensa colectiva",focus:"Cooperación internacional y tecnología compartida",budget:2.8,land:.88,air:1,sea:1.02,defense:1.12,research:1.08},
  anarchy:{name:"Redes comunitarias",focus:"Protección distribuida y coordinación autónoma",budget:2.1,land:.82,air:.92,sea:.86,defense:1.20,research:.92},
  capitalism:{name:"Innovación competitiva",focus:"Investigación y desarrollo tecnológico",budget:3.5,land:.95,air:1.12,sea:1.08,defense:.96,research:1.18},
  neoliberal:{name:"Defensa tecnológica contratada",focus:"Automatización y servicios especializados",budget:2.7,land:.86,air:1.15,sea:1.02,defense:.98,research:1.15}
};

const EVENTS = [
  {year:10,title:"Transformación tecnológica",description:"Una nueva ola de innovación modifica la economía mundial."},
  {year:20,title:"Crisis económica internacional",description:"Una crisis comercial afecta a las siete sociedades."},
  {year:35,title:"Avances médicos",description:"Los descubrimientos médicos abren nuevas posibilidades."},
  {year:50,title:"Crisis climática",description:"Los problemas ambientales exigen nuevas respuestas."},
  {year:65,title:"Revolución tecnológica",description:"La automatización transforma el trabajo y la producción."},
  {year:80,title:"Tensión internacional",description:"Aumentan las tensiones diplomáticas entre sociedades."},
  {year:90,title:"Nueva etapa histórica",description:"Las sociedades afrontan los últimos años de la simulación."}
];

const ERAS = [
  {from:0,name:"Primera modernización",systems:["Malla de vigilancia autónoma","Vehículos de apoyo inteligentes","Escudos defensivos experimentales"]},
  {from:20,name:"Era de sistemas inteligentes",systems:["Red de reconocimiento autónomo","Plataformas aéreas no tripuladas","Protección automatizada"]},
  {from:45,name:"Era de integración avanzada",systems:["Coordinación robótica avanzada","Escudo energético experimental","Red defensiva predictiva"]},
  {from:75,name:"Era futurista",systems:["Malla orbital ficticia","Escudo planetario experimental","Sistemas autónomos de protección"]}
];

const START = {
  population:1000000,economy:50,wellbeing:50,freedom:50,stability:60,
  education:70,health:75,equality:50,innovation:40,sustainability:55,
  debt:40,employment:92,legitimacy:55,gdp_per_capita:25000,
  technology:35,trade_volume:2.5,trade_balance:0
};

const $ = id => document.getElementById(id);

let game;
let selected = "monarchy";
let timer = null;
let worldMap = null;
let worldLayer = null;

// =============================================
// UTILIDADES
// =============================================

function clamp(value,min=0,max=100){
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;
}

function round(value,digits=1){
  const n=Number(value);
  if(!Number.isFinite(n))return 0;
  const f=Math.pow(10,digits);
  return Math.round(n*f)/f;
}

function deterministicShock(key,month,amplitude,salt=0){
  let hash=month*374761393+salt*668265263;
  for(let i=0;i<key.length;i++){
    hash=Math.imul(hash^key.charCodeAt(i),2654435761);
  }
  hash=Math.imul(hash^(hash>>>13),1274126177);
  hash=(hash^(hash>>>16))>>>0;
  return ((hash/4294967295)*2-1)*amplitude;
}

function formatNumber(value){
  return new Intl.NumberFormat("es-ES",{maximumFractionDigits:0}).format(value||0);
}

function escapeHTML(value){
  return String(value).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[c]);
}

function clone(value){
  return JSON.parse(JSON.stringify(value));
}

function dateInfo(monthOffset){
  const total=2026*12+monthOffset;
  return {year:Math.floor(total/12),month:total%12};
}

function calendarYear(offset){
  return dateInfo(offset).year;
}

function calendarMonth(offset){
  return MONTHS[dateInfo(offset).month];
}

function currentDate(){
  return `${calendarMonth(game.month)} ${calendarYear(game.month)}`;
}

function addLog(text){
  game.recent.unshift({month:game.month,text});
  game.recent=game.recent.slice(0,40);
}

function isYearEnd(){
  return game.month>0&&game.month%12===0;
}

function isDecadeEnd(){
  return game.month>0&&game.month%120===0;
}

// =============================================
// CREACIÓN DE PARTIDAS Y SOCIEDADES
// =============================================

function createMilitary(agent){
  const d=DOCTRINES[agent.key];
  return {
    doctrine:d.name,focus:d.focus,budget:d.budget,
    land:round(35*d.land),air:round(30*d.air),sea:round(28*d.sea),
    defense:round(40*d.defense),research:round(30*d.research),
    readiness:55,technology:20,capacity:35,experience:10,
    era:ERAS[0].name,systems:clone(ERAS[0].systems)
  };
}

function createSociety(agent){
  return {
    key:agent.key,name:agent.name,title:agent.title,
    description:agent.description,...clone(START),
    gdp:25,tax_revenue:6.75,public_spending_amount:3.25,
    budget_balance:3.5,interest_payments:.35,
    birth_rate:14,death_rate:8,migration_rate:0,
    research_spending:.5,policy:null,military:createMilitary(agent)
  };
}

function newGame(){
  const societies={};
  AGENTS.forEach(a=>societies[a.key]=createSociety(a));

  const diplomacy={};
  AGENTS.forEach(a=>{
    diplomacy[a.key]={};
    AGENTS.forEach(b=>{
      if(a.key!==b.key)diplomacy[a.key][b.key]=10;
    });
  });

  return {
    month:0,
    max_month:MAX_MONTH,
    societies,
    diplomacy,
    history:[],
    recent:[],
    event:null,
    reports:{annual:[],decade:[]},
    wars:{active:[],history:[],nextId:1,cooldowns:{}}
  };
}

// =============================================
// ADAPTAR PARTIDAS ANTIGUAS
// =============================================

function normalizeGame(saved){
  const fresh=newGame();
  if(!saved||!saved.societies)return fresh;

  const oldYear=Number(saved.year)||0;

  fresh.month=Number.isFinite(Number(saved.month))
    ?clamp(Number(saved.month),0,MAX_MONTH)
    :clamp(oldYear*12,0,MAX_MONTH);

  fresh.history=Array.isArray(saved.history)?saved.history:[];
  fresh.recent=Array.isArray(saved.recent)?saved.recent:[];
  fresh.event=saved.event||null;

  AGENTS.forEach(agent=>{
    const old=saved.societies[agent.key];
    if(!old)return;

    fresh.societies[agent.key]={
      ...fresh.societies[agent.key],
      ...old,
      military:{
        ...fresh.societies[agent.key].military,
        ...(old.military||{})
      }
    };
  });

  if(saved.diplomacy){
    AGENTS.forEach(a=>AGENTS.forEach(b=>{
      if(a.key===b.key)return;
      const v=saved.diplomacy[a.key]?.[b.key];
      if(Number.isFinite(Number(v))){
        fresh.diplomacy[a.key][b.key]=Number(v);
      }
    }));
  }

  if(saved.wars){
    fresh.wars={
      ...fresh.wars,
      ...saved.wars,
      active:Array.isArray(saved.wars.active)?saved.wars.active:[],
      history:Array.isArray(saved.wars.history)?saved.wars.history:[],
      cooldowns:saved.wars.cooldowns||{}
    };

    fresh.wars.active.forEach(w=>{
      w.startYear=Number(w.startYear)||0;
      w.startMonth=Number.isFinite(w.startMonth)
        ?w.startMonth:w.startYear*12;
      w.durationMonths=Number.isFinite(w.durationMonths)
        ?w.durationMonths:(w.duration||0)*12;
    });
  }

  if(saved.reports){
    fresh.reports={
      annual:Array.isArray(saved.reports.annual)?saved.reports.annual:[],
      decade:Array.isArray(saved.reports.decade)?saved.reports.decade:[]
    };
  }

  if(saved.report&&!fresh.reports.annual.length){
    fresh.reports.annual.push(saved.report);
  }

  return fresh;
}

// =============================================
// GUARDADO Y CARGA
// =============================================

function saveGame(){
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify(game));
  }catch(e){
    console.error("No se pudo guardar:",e);
  }
}

function loadGame(){
  try{
    const saved=localStorage.getItem(SAVE_KEY);
    return saved?normalizeGame(JSON.parse(saved)):newGame();
  }catch(e){
    console.error("No se pudo cargar:",e);
    return newGame();
  }
}

// =============================================
// POLÍTICAS
// =============================================

function choosePolicy(agent,s){
  const p=agent.priorities;
  const crisis=Math.max(0,60-s.economy);
  const healthGap=Math.max(0,65-s.health);
  const educationGap=Math.max(0,70-s.education);

  return {
    investment:.35+p[0]*.22+Math.min(crisis,30)*.004,
    services:.25+p[2]*.32+Math.min(healthGap,30)*.003,
    education:.25+p[2]*.24+Math.min(educationGap,30)*.003,
    green:.18+p[4]*.36,
    redistribution:.12+p[1]*.38,
    tax:agent.tax,
    public_spending:agent.spending,
    market:agent.market,
    coordination:agent.coordination
  };
}

// =============================================
// SISTEMA MILITAR ABSTRACTO
// =============================================

function getEra(year){
  let era=ERAS[0];
  ERAS.forEach(item=>{
    if(year>=2026+item.from)era=item;
  });
  return era;
}

function isAtWar(key){
  return game.wars.active.some(w=>w.a===key||w.b===key);
}

function updateMilitary(agent,s){
  const d=DOCTRINES[agent.key];
  const m=s.military;
  const year=calendarYear(game.month);

  // Corrección: expresiones ternarias escritas correctamente.
  const warPressure=isAtWar(agent.key)?0.8:0;
  const pressure=s.stability<35?0.25:0;

  m.budget=clamp(
    d.budget+(s.economy/100)*.45+pressure+warPressure,
    1,
    8
  );

  const investment=m.budget/100/12;

  m.land=clamp(m.land+investment*1.7*d.land,0,100);
  m.air=clamp(m.air+investment*1.8*d.air+s.innovation*.006/12,0,100);
  m.sea=clamp(m.sea+investment*1.4*d.sea+s.trade_volume*.01/12,0,100);
  m.defense=clamp(m.defense+investment*1.8*d.defense+s.technology*.008/12,0,100);
  m.research=clamp(m.research+investment*1.5*d.research+s.education*.006/12,0,100);
  m.technology=clamp(m.technology+.15/12+s.technology*.009/12+m.research*.008/12,0,100);

  m.readiness=clamp(
    m.readiness+.12/12-(isAtWar(agent.key)?0.3/12:0),
    0,
    100
  );

  m.experience=clamp(
    m.experience+(isAtWar(agent.key)?0.25/12:0.04/12),
    0,
    100
  );

  m.capacity=round(
    m.land*.28+m.air*.23+m.sea*.17+m.defense*.22+m.technology*.10
  );

  const era=getEra(year);
  m.era=era.name;
  m.systems=clone(era.systems);
}

function getMilitaryStrength(key,defending=false){
  const m=game.societies[key].military;
  const score=m.capacity*.45+m.technology*.20+
    m.readiness*.20+m.experience*.05;

  return round(
    score+(defending?m.defense*.20:(m.land+m.air+m.sea)/3*.20)
  );
}

// =============================================
// DIPLOMACIA Y CONFLICTOS
// =============================================

function relationBetween(a,b){
  return game.diplomacy[a]?.[b]??0;
}

function setRelation(a,b,value){
  const v=clamp(value,-100,100);
  game.diplomacy[a][b]=v;
  game.diplomacy[b][a]=v;
}

function updateDiplomacy(){
  AGENTS.forEach((a,i)=>AGENTS.slice(i+1).forEach(b=>{
    const sa=game.societies[a.key];
    const sb=game.societies[b.key];
    const difference=Math.abs(sa.wellbeing-sb.wellbeing);

    let change=(.3-difference*.012)/12;

    if(a.key==="athens"||b.key==="athens")change+=.05/12;
    if(a.key==="fascist"||b.key==="fascist")change-=.12/12;
    if(isAtWar(a.key)||isAtWar(b.key))change-=.35/12;

    setRelation(
      a.key,
      b.key,
      relationBetween(a.key,b.key)+change
    );
  }));
}

function warExists(a,b){
  return game.wars.active.some(w=>
    (w.a===a&&w.b===b)||(w.a===b&&w.b===a)
  );
}

function declareWar(a,b){
  if(a===b||warExists(a,b)||game.wars.active.length>=2)return false;

  const pair=[a,b].sort().join("-");
  if((game.wars.cooldowns[pair]||0)>game.month)return false;
  if(relationBetween(a,b)>-48)return false;

  game.wars.active.push({
    id:game.wars.nextId++,
    a,b,
    startMonth:game.month,
    durationMonths:0,
    status:"Conflicto activo",
    scoreA:0,
    scoreB:0,
    lastResult:"La tensión diplomática ha desembocado en un conflicto.",
    systemsA:clone(game.societies[a].military.systems),
    systemsB:clone(game.societies[b].military.systems)
  });

  setRelation(a,b,Math.min(-75,relationBetween(a,b)-10));

  addLog(
    `Comienza un conflicto entre ${game.societies[a].name} y ${game.societies[b].name}.`
  );

  return true;
}

function considerWars(){
  if(game.wars.active.length>=2)return;

  const candidates=[];

  for(let i=0;i<AGENTS.length;i++){
    for(let j=i+1;j<AGENTS.length;j++){
      const a=AGENTS[i].key;
      const b=AGENTS[j].key;
      const relation=relationBetween(a,b);
      const pair=[a,b].sort().join("-");

      if(
        relation>-48||
        warExists(a,b)||
        (game.wars.cooldowns[pair]||0)>game.month
      )continue;

      const pressure=deterministicShock(pair,game.month,18,19);

      if(-relation>=55+pressure){
        candidates.push({a,b,tension:-relation});
      }
    }
  }

  candidates.sort((a,b)=>b.tension-a.tension);

  for(const c of candidates){
    if(game.wars.active.length>=2)break;
    declareWar(c.a,c.b);
  }
}

function resolveWars(){
  const finished=[];

  game.wars.active.forEach(w=>{
    w.durationMonths=(w.durationMonths||0)+1;

    const a=game.societies[w.a];
    const b=game.societies[w.b];

    const strengthA=getMilitaryStrength(w.a);
    const strengthB=getMilitaryStrength(w.b);
    const defenseA=getMilitaryStrength(w.a,true);
    const defenseB=getMilitaryStrength(w.b,true);

    const scoreA=strengthA*.58+defenseB*.18+a.stability*.12+a.economy*.12;
    const scoreB=strengthB*.58+defenseA*.18+b.stability*.12+b.economy*.12;

    const variation=deterministicShock(
      `${w.a}-${w.b}`,game.month,3,w.id
    );

    w.scoreA=round(scoreA+variation);
    w.scoreB=round(scoreB-variation);

    a.economy=clamp(a.economy-.32/12);
    b.economy=clamp(b.economy-.32/12);
    a.stability=clamp(a.stability-.22/12);
    b.stability=clamp(b.stability-.22/12);
    a.debt=clamp(a.debt+.18/12,0,200);
    b.debt=clamp(b.debt+.18/12,0,200);

    const difference=Math.abs(w.scoreA-w.scoreB);

    w.lastResult=w.scoreA>w.scoreB
      ?`${a.name} obtiene ventaja estratégica en este mes.`
      :w.scoreB>w.scoreA
        ?`${b.name} obtiene ventaja estratégica en este mes.`
        :"El equilibrio estratégico continúa sin cambios decisivos.";

    const exhausted=w.durationMonths>=24;
    const negotiated=w.durationMonths>=12&&difference<5;
    const decisive=w.durationMonths>=18&&difference>16;

    if(exhausted||negotiated||decisive){
      let winner=null;

      if(decisive||difference>7){
        winner=w.scoreA>w.scoreB?w.a:w.b;
      }

      const loser=winner?(winner===w.a?w.b:w.a):null;

      w.status=winner
        ?`Ventaja final: ${game.societies[winner].name}`
        :"Paz negociada";

      w.endMonth=game.month;
      w.winner=winner;
      w.loser=loser;

      w.lastResult=winner
        ?`${game.societies[winner].name} termina el conflicto con ventaja estratégica.`
        :"Ambas sociedades acuerdan terminar el conflicto sin vencedor claro.";

      setRelation(
        w.a,
        w.b,
        Math.max(-35,relationBetween(w.a,w.b)+35)
      );

      game.wars.cooldowns[[w.a,w.b].sort().join("-")]=game.month+96;

      if(winner){
        game.societies[winner].legitimacy=clamp(
          game.societies[winner].legitimacy+1.2
        );
        game.societies[loser].legitimacy=clamp(
          game.societies[loser].legitimacy-1
        );
      }

      finished.push(w);
    }
  });

  finished.forEach(w=>{
    game.wars.active=game.wars.active.filter(item=>item.id!==w.id);
    game.wars.history.unshift(w);
    game.wars.history=game.wars.history.slice(0,200);

    addLog(
      `Finaliza el conflicto entre ${game.societies[w.a].name} y ${game.societies[w.b].name}: ${w.status}.`
    );
  });
}

// =============================================
// ACONTECIMIENTOS
// =============================================

function applyEventEffects(event){
  if(!event)return;

  AGENTS.forEach(agent=>{
    const s=game.societies[agent.key];

    switch(event.year){
      case 10:
        s.innovation=clamp(s.innovation+.6);
        s.technology=clamp(s.technology+.8);
        break;
      case 20:
        s.economy=clamp(s.economy-1.2);
        s.employment=clamp(s.employment-.8);
        s.stability=clamp(s.stability-.4);
        break;
      case 35:
        s.health=clamp(s.health+.8);
        break;
      case 50:
        s.sustainability=clamp(s.sustainability-1.4);
        s.economy=clamp(s.economy-.4);
        break;
      case 65:
        s.innovation=clamp(s.innovation+1.2);
        s.technology=clamp(s.technology+.8);
        s.employment=clamp(s.employment-.5);
        break;
      case 80:
        s.stability=clamp(s.stability-.3);
        break;
      case 90:
        s.innovation=clamp(s.innovation+.5);
        s.technology=clamp(s.technology+.5);
        break;
    }
  });
}

// =============================================
// INFORMES ANUALES Y POR DÉCADA
// =============================================

function makeReport(type){
  const year=calendarYear(game.month);

  const rows=AGENTS.map(agent=>{
    const s=game.societies[agent.key];

    return {
      key:agent.key,
      name:agent.name,
      wellbeing:round(s.wellbeing),
      economy:round(s.economy),
      freedom:round(s.freedom),
      stability:round(s.stability),
      education:round(s.education),
      health:round(s.health),
      equality:round(s.equality),
      sustainability:round(s.sustainability),
      population:s.population,
      gdp:s.gdp,
      technology:round(s.technology),
      debt:round(s.debt),
      military:round(s.military.capacity),
      militaryBudget:round(s.military.budget,2)
    };
  });

  const sorted=[...rows].sort((a,b)=>b.wellbeing-a.wellbeing);

  const wars=game.wars.history.filter(w=>{
    const end=w.endMonth??game.month;

    return type==="annual"
      ?end>game.month-12&&end<=game.month
      :end>game.month-120&&end<=game.month;
  });

  return {
    type,
    year,
    month:game.month,
    period:type==="annual"?`${year}`:`${year-9}–${year}`,
    rows,
    leader:sorted[0],
    wars:wars.map(w=>({
      a:w.a,b:w.b,status:w.status,
      startMonth:w.startMonth,endMonth:w.endMonth
    })),
    activeWars:game.wars.active.length
  };
}

function createAutomaticReports(){
  if(isYearEnd()){
    const report=makeReport("annual");
    const existing=game.reports.annual.some(
      r=>r.month===game.month
    );

    if(!existing){
      game.reports.annual.unshift(report);
      addLog(`Se archiva el informe anual de ${report.year}.`);
    }
  }

  if(isDecadeEnd()){
    const report=makeReport("decade");
    const existing=game.reports.decade.some(
      r=>r.month===game.month
    );

    if(!existing){
      game.reports.decade.unshift(report);
      addLog(`Se archiva el informe de la década ${report.period}.`);
    }
  }

  game.reports.annual=game.reports.annual.slice(0,100);
  game.reports.decade=game.reports.decade.slice(0,10);
}

// =============================================
// AVANZAR UN MES
// =============================================

function advanceMonth(){
  if(game.month>=MAX_MONTH){
    stopAuto();
    return;
  }

  game.month++;

  const year=calendarYear(game.month);
  const monthNumber=dateInfo(game.month).month;

  const event=monthNumber===0
    ?EVENTS.find(e=>e.year===year-2026)
    :null;

  game.event=event||null;

  AGENTS.forEach(agent=>{
    const s=game.societies[agent.key];
    const p=choosePolicy(agent,s);

    s.policy=p;

    const shock=deterministicShock(
      agent.key,
      game.month,
      event?1.5/12:.6/12,
      1
    );

    const annualGrowth=
      .45+p.investment*1.8+p.market*.65+
      p.coordination*.35-p.tax*.65-p.public_spending*.25;

    const growth=annualGrowth/12+shock;

    s.economy=clamp(s.economy+growth);

    s.innovation=clamp(
      s.innovation+(.25+p.investment*1.2+p.market*.35)/12
    );

    s.technology=clamp(
      s.technology+(.2+s.innovation*.012)/12
    );

    s.education=clamp(
      s.education+(.12+p.education*.9)/12
    );

    s.health=clamp(
      s.health+(.10+p.services*.8+s.technology*.003)/12
    );

    s.equality=clamp(
      s.equality+(p.redistribution*.65-p.market*.12)/12+
      deterministicShock(agent.key,game.month,.25/12,2)
    );

    s.sustainability=clamp(
      s.sustainability+(p.green*.7-p.investment*.08)/12+
      deterministicShock(agent.key,game.month,.15/12,3)
    );

    const freedomChange={
      monarchy:-.10,
      fascist:-.65,
      communist:-.40,
      athens:.35,
      anarchy:.45,
      capitalism:.12,
      neoliberal:.08
    }[agent.key];

    s.freedom=clamp(s.freedom+freedomChange/12);

    s.stability=clamp(
      s.stability+(
        p.coordination*.25-Math.max(0,50-s.economy)*.012
      )/12+
      deterministicShock(agent.key,game.month,.25/12,4)
    );

    s.employment=clamp(
      s.employment+(
        p.investment*.35-(s.technology>75?.12:0)
      )/12+
      deterministicShock(agent.key,game.month,.25/12,5)
    );

    s.tax_revenue=round(s.gdp*p.tax/12,3);
    s.public_spending_amount=round(s.gdp*p.public_spending*.13/12,3);
    s.interest_payments=round(s.debt*.008/12,3);
    s.budget_balance=round(
      s.tax_revenue-s.public_spending_amount-s.interest_payments,
      3
    );

    s.debt=clamp(s.debt-s.budget_balance*.08,0,200);

    const monthlyGrowth=1+growth/100;
    s.gdp_per_capita=Math.max(
      1000,
      s.gdp_per_capita*monthlyGrowth
    );

    s.birth_rate=Math.max(4,14-s.health*.035);
    s.death_rate=Math.max(3,10-s.health*.045);

    s.migration_rate=round(
      (s.economy-50)*.015+(s.wellbeing-50)*.01,
      2
    );

    const populationChange=(
      s.birth_rate-s.death_rate+s.migration_rate
    )/12000;

    s.population=Math.max(
      100000,
      Math.round(s.population*(1+populationChange))
    );

    s.gdp=round(
      s.population*s.gdp_per_capita/1000000000,
      2
    );

    s.wellbeing=round((
      s.health+s.education+s.economy+
      s.equality+s.freedom+s.sustainability
    )/6);

    s.legitimacy=clamp(
      s.legitimacy+(
        (s.wellbeing-50)*.015+
        (s.stability-50)*.008-
        (agent.key==="fascist"?.08:0)
      )/12
    );

    s.trade_volume=round(
      Math.max(0,s.trade_volume+p.market*.04/12),
      2
    );

    s.trade_balance=round(
      (p.market-.5)*s.trade_volume,
      2
    );

    updateMilitary(agent,s);
  });

  applyEventEffects(event);
  updateDiplomacy();
  resolveWars();
  considerWars();

  if(event)addLog(event.title);

  if(isYearEnd()||isDecadeEnd()){
    const snapshot={
      month:game.month,
      year,
      societies:{}
    };

    AGENTS.forEach(agent=>{
      const s=game.societies[agent.key];

      snapshot.societies[agent.key]={
        wellbeing:s.wellbeing,
        economy:s.economy,
        freedom:s.freedom,
        stability:s.stability,
        population:s.population,
        gdp:s.gdp,
        military:s.military.capacity
      };
    });

    game.history.push(snapshot);
  }

  if(isYearEnd()||isDecadeEnd()){
    createAutomaticReports();
  }

  addLog(
    `${currentDate()}: evolución mensual de las sociedades.`
  );

  saveGame();
  render();
}

// =============================================
// INTERFAZ: SOCIEDADES
// =============================================

function renderSocieties(){
  const container=$("societies");
  if(!container)return;

  container.innerHTML=AGENTS.map((agent,index)=>{
    const s=game.societies[agent.key];

    return `
      <article class="society ${selected===agent.key?"active":""}" data-key="${agent.key}">
        <div class="society-top">
          <span class="society-dot" style="background:${COLORS[index]}"></span>
          <h3>${escapeHTML(agent.name)}</h3>
        </div>
        <p>${escapeHTML(agent.description)}</p>
        <div class="metric"><span>Bienestar</span><strong>${round(s.wellbeing)}</strong></div>
        <div class="bar"><span style="display:block;width:${clamp(s.wellbeing)}%;height:100%;background:${COLORS[index]}"></span></div>
        <div class="metric"><span>Economía</span><strong>${round(s.economy)}</strong></div>
        <div class="bar"><span style="display:block;width:${clamp(s.economy)}%;height:100%;background:${COLORS[index]}"></span></div>
        <div class="metric"><span>Libertad</span><strong>${round(s.freedom)}</strong></div>
        <div class="bar"><span style="display:block;width:${clamp(s.freedom)}%;height:100%;background:${COLORS[index]}"></span></div>
        <small>Población: ${formatNumber(s.population)}</small>
      </article>
    `;
  }).join("");

  container.querySelectorAll(".society").forEach(card=>{
    card.addEventListener("click",()=>{
      selected=card.dataset.key;
      render();
    });
  });
}

// =============================================
// GRÁFICO
// =============================================

function renderDetail(){
  const agent=AGENTS.find(a=>a.key===selected);

  if($("detail-title")){
    $("detail-title").textContent=agent
      ?agent.name
      :"Comparación global";
  }

  if($("detail-sub")){
    $("detail-sub").textContent=agent
      ?agent.description
      :"Bienestar de las siete sociedades";
  }

  drawChart();
}

function drawChart(){
  const canvas=$("chart");
  if(!canvas)return;

  const ctx=canvas.getContext("2d");
  if(!ctx)return;

  const width=canvas.clientWidth||600;
  const height=250;
  const ratio=window.devicePixelRatio||1;

  canvas.width=width*ratio;
  canvas.height=height*ratio;

  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);

  if(!game.history.length){
    ctx.fillStyle="#aab5c5";
    ctx.font="14px sans-serif";
    ctx.fillText(
      "Los gráficos anuales aparecerán al terminar el primer año.",
      12,
      35
    );
    return;
  }

  const pad=30;
  const gw=width-pad*2;
  const gh=height-pad*2;

  ctx.strokeStyle="rgba(180,190,210,0.18)";

  [0,25,50,75,100].forEach(v=>{
    const y=pad+gh*(1-v/100);
    ctx.beginPath();
    ctx.moveTo(pad,y);
    ctx.lineTo(width-pad,y);
    ctx.stroke();
  });

  const list=selected
    ?AGENTS.filter(a=>a.key===selected)
    :AGENTS;

  list.forEach(agent=>{
    const index=AGENTS.findIndex(a=>a.key===agent.key);

    ctx.strokeStyle=COLORS[index];
    ctx.lineWidth=2.5;
    ctx.beginPath();

    game.history.forEach((snap,i)=>{
      const value=snap.societies[agent.key].wellbeing;
      const x=pad+(
        game.history.length===1
          ?0
          :i/(game.history.length-1)*gw
      );

      const y=pad+gh*(1-value/100);

      if(i===0)ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    });

    ctx.stroke();
  });
}

// =============================================
// PANEL MILITAR
// =============================================

function renderMilitary(){
  const container=$("military");
  if(!container)return;

  container.innerHTML=AGENTS.map((agent,index)=>{
    const m=game.societies[agent.key].military;

    return `
      <article class="military-card">
        <h3><span style="color:${COLORS[index]}">●</span> ${escapeHTML(agent.name)}</h3>
        <span class="military-doctrine">${escapeHTML(m.doctrine)}</span>
        <p>${escapeHTML(m.focus)}</p>
        <div class="military-stats">
          ${[
            ["Presupuesto de defensa",round(m.budget,2)+"%"],
            ["Capacidad global",round(m.capacity)],
            ["Capacidad terrestre",round(m.land)],
            ["Capacidad aérea",round(m.air)],
            ["Capacidad naval",round(m.sea)],
            ["Defensa",round(m.defense)],
            ["Investigación militar",round(m.research)],
            ["Preparación",round(m.readiness)]
          ].map(([label,value])=>`
            <div class="military-stat">
              <span>${label}</span><b>${value}</b>
            </div>
          `).join("")}
        </div>
        <div class="military-tech">
          <p><strong>Era:</strong> ${escapeHTML(m.era)}</p>
          <p><strong>Tecnología militar:</strong> ${round(m.technology)}</p>
          <p><strong>Sistemas ficticios:</strong></p>
          <ul>${m.systems.map(x=>`<li>${escapeHTML(x)}</li>`).join("")}</ul>
        </div>
      </article>
    `;
  }).join("");
}

// =============================================
// PANEL DE CONFLICTOS
// =============================================

function renderWars(){
  const container=$("wars");
  if(!container)return;

  const active=game.wars.active;
  const history=game.wars.history;

  if(!active.length&&!history.length){
    container.innerHTML=`
      <p>No hay guerras registradas. Las tensiones diplomáticas pueden provocar conflictos durante la simulación.</p>
    `;
    return;
  }

  const activeHTML=active.map(w=>{
    const a=game.societies[w.a];
    const b=game.societies[w.b];
    const duration=w.durationMonths||0;

    return `
      <article class="war-card">
        <span class="war-status">CONFLICTO ACTIVO</span>
        <h3>${escapeHTML(a.name)} — ${escapeHTML(b.name)}</h3>
        <p>Inicio: ${calendarMonth(w.startMonth)} ${calendarYear(w.startMonth)} · Duración: ${duration} meses</p>
        <div class="war-participants">
          <div class="war-side">
            <strong>${escapeHTML(a.name)}</strong>
            <p>Capacidad estratégica: ${round(getMilitaryStrength(w.a))}</p>
            <p>Defensa: ${round(a.military.defense)}</p>
            <p>Tecnología: ${round(a.military.technology)}</p>
            <p>Sistemas: ${w.systemsA.map(escapeHTML).join(", ")}</p>
          </div>
          <div class="war-side">
            <strong>${escapeHTML(b.name)}</strong>
            <p>Capacidad estratégica: ${round(getMilitaryStrength(w.b))}</p>
            <p>Defensa: ${round(b.military.defense)}</p>
            <p>Tecnología: ${round(b.military.technology)}</p>
            <p>Sistemas: ${w.systemsB.map(escapeHTML).join(", ")}</p>
          </div>
        </div>
        <div class="war-score">
          <span>Índice A <b>${round(w.scoreA)}</b></span>
          <span>Índice B <b>${round(w.scoreB)}</b></span>
        </div>
        <div class="war-result">${escapeHTML(w.lastResult)}</div>
        <p><small>Resultados calculados mediante indicadores abstractos.</small></p>
      </article>
    `;
  }).join("");

  const historyHTML=history.length?`
    <h3>Conflictos finalizados</h3>
    ${history.map(w=>{
      const a=game.societies[w.a];
      const b=game.societies[w.b];
      const start=w.startMonth??(w.startYear||0)*12;
      const end=w.endMonth??start;

      return `
        <article class="war-card war-peace">
          <span class="war-status">FINALIZADO</span>
          <h3>${escapeHTML(a.name)} — ${escapeHTML(b.name)}</h3>
          <p>${calendarMonth(start)} ${calendarYear(start)} – ${calendarMonth(end)} ${calendarYear(end)}</p>
          <div class="war-result">
            ${escapeHTML(w.status)}. ${escapeHTML(w.lastResult)}
          </div>
        </article>
      `;
    }).join("")}
  `:"";

  container.innerHTML=activeHTML+historyHTML;
}

// =============================================
// DIPLOMACIA
// =============================================

function renderDiplomacy(){
  const container=$("diplomacy");
  if(!container)return;

  let html="<div class='diplomacy-table'><table><thead><tr><th>Sociedad</th>";

  html+=AGENTS.map(a=>
    `<th>${escapeHTML(a.name.split(" ")[0])}</th>`
  ).join("");

  html+="</tr></thead><tbody>";

  AGENTS.forEach(a=>{
    html+=`<tr><th>${escapeHTML(a.name)}</th>`;

    AGENTS.forEach(b=>{
      html+=a.key===b.key
        ?"<td>—</td>"
        :`<td>${round(relationBetween(a.key,b.key),0)}</td>`;
    });

    html+="</tr>";
  });

  container.innerHTML=html+"</tbody></table></div>";
}

// =============================================
// HISTORIAL
// =============================================

function renderHistory(){
  const container=$("history");
  if(!container)return;

  if(!game.recent.length){
    container.innerHTML="<p>Aún no hay acontecimientos. Avanza el primer mes.</p>";
    return;
  }

  container.innerHTML=game.recent.map(item=>{
    const m=Number.isFinite(item.month)
      ?item.month
      :(item.year||2026)-2026;

    return `
      <div class="entry">
        <time>${calendarMonth(m)} ${calendarYear(m)}</time>
        <strong>${escapeHTML(item.text)}</strong>
      </div>
    `;
  }).join("");
}

// =============================================
// INFORMES HISTÓRICOS
// =============================================

function ensureReportControls(){
  const content=$("report-content");
  if(!content||$("report-archive"))return;

  const panel=document.createElement("div");
  panel.id="report-archive";

  panel.innerHTML=`
    <div style="display:grid;gap:12px;margin:12px 0">
      <label for="annual-select"><strong>Consultar informe anual</strong></label>
      <select id="annual-select" style="width:100%;padding:10px;border-radius:8px">
        <option value="">Selecciona un año</option>
      </select>
      <label for="decade-select"><strong>Consultar informe por década</strong></label>
      <select id="decade-select" style="width:100%;padding:10px;border-radius:8px">
        <option value="">Selecciona una década</option>
      </select>
      <button id="current-report" type="button">Ver situación actual</button>
    </div>
    <div id="archive-report"></div>
  `;

  content.parentNode.insertBefore(panel,content);

  $("annual-select").addEventListener("change",e=>{
    const report=game.reports.annual.find(
      r=>String(r.month)===e.target.value
    );
    if(report)renderArchivedReport(report);
  });

  $("decade-select").addEventListener("change",e=>{
    const report=game.reports.decade.find(
      r=>String(r.month)===e.target.value
    );
    if(report)renderArchivedReport(report);
  });

  $("current-report").addEventListener("click",()=>{
    $("archive-report").innerHTML=
      "<p>Selecciona un informe anual o de década para consultar el archivo histórico.</p>";
  });
}

function updateReportSelectors(){
  ensureReportControls();

  if(!$("annual-select"))return;

  const annual=$("annual-select");
  const decade=$("decade-select");

  const oldAnnual=annual.value;
  const oldDecade=decade.value;

  annual.innerHTML=
    '<option value="">Selecciona un año</option>'+
    game.reports.annual.map(r=>
      `<option value="${r.month}">${r.year}</option>`
    ).join("");

  decade.innerHTML=
    '<option value="">Selecciona una década</option>'+
    game.reports.decade.map(r=>
      `<option value="${r.month}">${escapeHTML(r.period)}</option>`
    ).join("");

  if([...annual.options].some(o=>o.value===oldAnnual)){
    annual.value=oldAnnual;
  }

  if([...decade.options].some(o=>o.value===oldDecade)){
    decade.value=oldDecade;
  }
}

function renderArchivedReport(report){
  const container=$("archive-report");
  if(!container)return;

  const title=report.type==="annual"
    ?`Informe anual de ${report.year}`
    :`Informe de la década ${report.period}`;

  container.innerHTML=`
    <h3>${escapeHTML(title)}</h3>
    <p>Sociedad con mayor bienestar:
      <strong>${escapeHTML(report.leader.name)}</strong>
      (${round(report.leader.wellbeing)} puntos).
    </p>
    <p>Conflictos finalizados durante el periodo: ${report.wars.length}
      · Conflictos activos al cierre: ${report.activeWars}
    </p>
    <div class="report-table">
      <table>
        <thead>
          <tr>
            <th>Sociedad</th><th>Bienestar</th><th>Economía</th>
            <th>Libertad</th><th>Estabilidad</th><th>Educación</th>
            <th>Sanidad</th><th>Población</th><th>Tecnología</th>
            <th>Capacidad militar</th><th>Defensa % PIB</th>
          </tr>
        </thead>
        <tbody>
          ${report.rows.map(r=>`
            <tr>
              <td>${escapeHTML(r.name)}</td>
              <td>${round(r.wellbeing)}</td>
              <td>${round(r.economy)}</td>
              <td>${round(r.freedom)}</td>
              <td>${round(r.stability)}</td>
              <td>${round(r.education)}</td>
              <td>${round(r.health)}</td>
              <td>${formatNumber(r.population)}</td>
              <td>${round(r.technology)}</td>
              <td>${round(r.military)}</td>
              <td>${round(r.militaryBudget,2)}%</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    ${report.wars.length?`
      <h4>Conflictos del periodo</h4>
      <ul>
        ${report.wars.map(w=>`
          <li>
            ${escapeHTML(game.societies[w.a]?.name||w.a)}
            —
            ${escapeHTML(game.societies[w.b]?.name||w.b)}:
            ${escapeHTML(w.status)}
          </li>
        `).join("")}
      </ul>
    `:"<p>No se registraron conflictos finalizados durante este periodo.</p>"}
  `;
}

function renderReport(){
  updateReportSelectors();

  const subtitle=$("report-sub");
  const content=$("report-content");

  if(!subtitle||!content)return;

  subtitle.textContent=`Fecha actual: ${currentDate()}`;

  content.innerHTML=
    "<p>Los informes se guardan automáticamente al finalizar cada año y cada década. Utiliza los selectores para consultar informes anteriores.</p>";
}

// =============================================
// MAPA MUNDIAL INTERACTIVO
// =============================================

// Asigna cada país a una sociedad de forma determinista.
// Es una distribución ficticia para el simulador, no una
// representación de fronteras o soberanía reales.

function mapSocietyForCountry(countryName){
  let hash=0;
  const text=String(countryName||"");

  for(let i=0;i<text.length;i++){
    hash=(hash*31+text.charCodeAt(i))|0;
  }

  const index=Math.abs(hash)%AGENTS.length;
  return AGENTS[index];
}

function mapCountryName(feature){
  const p=feature.properties||{};

  return p.ADMIN||
    p.NAME||
    p.name||
    p.NAME_EN||
    "Territorio desconocido";
}

function mapStyle(feature){
  const name=mapCountryName(feature);
  const agent=mapSocietyForCountry(name);
  const index=AGENTS.findIndex(a=>a.key===agent.key);

  return {
    color:"#ffffff",
    weight:1,
    opacity:0.9,
    fillColor:COLORS[index],
    fillOpacity:0.72
  };
}

function showMapCountry(feature){
  const name=mapCountryName(feature);
  const agent=mapSocietyForCountry(name);
  const society=game.societies[agent.key];

  const info=$("world-map-info");
  if(!info)return;

  info.innerHTML=`
    <strong>${escapeHTML(name)}</strong>
    <p>Sociedad asignada: ${escapeHTML(agent.name)}</p>
    <p>Bienestar: ${round(society.wellbeing)}</p>
    <p>Economía: ${round(society.economy)}</p>
    <p>Libertad: ${round(society.freedom)}</p>
    <p>Estabilidad: ${round(society.stability)}</p>
  `;
}

function renderMapLegend(){
  const legend=$("world-map-legend");
  if(!legend)return;

  legend.innerHTML=AGENTS.map((agent,index)=>`
    <div style="display:flex;align-items:center;gap:6px">
      <span style="
        display:inline-block;
        width:14px;
        height:14px;
        border-radius:3px;
        background:${COLORS[index]}
      "></span>
      <span>${escapeHTML(agent.name)}</span>
    </div>
  `).join("");
}

async function renderWorldMap(){
  const container=$("world-map");
  const info=$("world-map-info");

  if(!container)return;

  if(typeof L==="undefined"){
    if(info){
      info.textContent=
        "No se ha podido cargar Leaflet. Comprueba tu conexión a Internet y el enlace del mapa en index.html.";
    }
    console.error("Leaflet no está disponible.");
    return;
  }

  // Evitar crear el mapa más de una vez.
  if(worldMap){
    worldMap.invalidateSize();
    return;
  }

  try{
    worldMap=L.map(container,{
      worldCopyJump:true,
      minZoom:2,
      maxZoom:7
    }).setView([20,0],2);

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom:7
      }
    ).addTo(worldMap);

    renderMapLegend();

    if(info){
      info.textContent="Cargando territorios del mapa mundial...";
    }

    const response=await fetch(
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"
    );

    if(!response.ok){
      throw new Error("No se pudieron descargar los datos geográficos.");
    }

    const geojson=await response.json();

    worldLayer=L.geoJSON(geojson,{
      style:mapStyle,
      onEachFeature:(feature,layer)=>{
        const name=mapCountryName(feature);
        const agent=mapSocietyForCountry(name);

        layer.bindTooltip(
          `${name} — ${agent.name}`,
          {sticky:true}
        );

        layer.on("click",()=>{
          showMapCountry(feature);
        });

        layer.on("mouseover",()=>{
          layer.setStyle({
            weight:2,
            color:"#263238",
            fillOpacity:0.9
          });
        });

        layer.on("mouseout",()=>{
          worldLayer.resetStyle(layer);
        });
      }
    }).addTo(worldMap);

    worldMap.fitBounds(worldLayer.getBounds());
    worldMap.invalidateSize();

    if(info){
      info.textContent=
        "Mapa cargado. Selecciona un país o territorio para consultar su sociedad.";
    }

  }catch(error){
    console.error("Error al cargar el mapa:",error);

    if(info){
      info.textContent=
        "No se pudo cargar el mapa. Comprueba tu conexión a Internet y vuelve a recargar la página.";
    }
  }
}

// =============================================
// INTERFAZ GENERAL
// =============================================

function render(){
  const date=currentDate();

  if($("year")){
    $("year").textContent=calendarYear(game.month);
  }

  if($("month-number")){
    $("month-number").textContent=dateInfo(game.month).month+1;
  }

  if($("phase")){
    $("phase").textContent=game.month>=MAX_MONTH
      ?"Simulación finalizada"
      :calendarMonth(game.month);
  }

  if($("step")){
    $("step").disabled=game.month>=MAX_MONTH;
  }

  if($("auto")){
    $("auto").disabled=game.month>=MAX_MONTH||timer!==null;
  }

  if($("stop")){
    $("stop").disabled=timer===null;
  }

  if($("event")){
    if(game.event){
      $("event").classList.remove("hidden");
      $("event").innerHTML=`
        <strong>${escapeHTML(game.event.title)}</strong>
        <p>${escapeHTML(game.event.description)}</p>
      `;
    }else{
      $("event").classList.add("hidden");
      $("event").textContent="";
    }
  }

  renderSocieties();
  renderDetail();
  renderDiplomacy();
  renderHistory();
  renderReport();
  renderMilitary();
  renderWars();
}

// =============================================
// MODO AUTOMÁTICO
// =============================================

function startAuto(){
  if(timer!==null||game.month>=MAX_MONTH)return;

  timer=setInterval(()=>{
    if(game.month>=MAX_MONTH){
      stopAuto();
      return;
    }

    advanceMonth();
  },700);

  render();
}

function stopAuto(){
  if(timer!==null){
    clearInterval(timer);
    timer=null;
  }

  render();
}

// =============================================
// REINICIAR PARTIDA
// =============================================

function resetGame(){
  const confirmed=window.confirm(
    "¿Quieres reiniciar el mundo? Se perderá la partida actual guardada en este navegador."
  );

  if(!confirmed)return;

  stopAuto();
  game=newGame();
  selected="monarchy";

  saveGame();
  render();
}

// =============================================
// EXPORTAR E IMPORTAR
// =============================================

function exportGame(){
  const blob=new Blob(
    [JSON.stringify(game,null,2)],
    {type:"application/json"}
  );

  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");

  link.href=url;
  link.download=
    `siete-civilizaciones-${calendarYear(game.month)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function importGame(file){
  if(!file)return;

  const reader=new FileReader();

  reader.onload=()=>{
    try{
      const imported=JSON.parse(reader.result);

      if(!imported||!imported.societies||!imported.diplomacy){
        throw new Error("Formato no válido");
      }

      AGENTS.forEach(a=>{
        if(!imported.societies[a.key]){
          throw new Error("Falta una sociedad");
        }
      });

      stopAuto();

      game=normalizeGame(imported);
      selected="monarchy";

      saveGame();
      render();

      window.alert("La partida se ha importado correctamente.");

    }catch(error){
      window.alert(
        "No se pudo importar la partida. Comprueba que sea una copia válida."
      );
      console.error(error);
    }
  };

  reader.readAsText(file);
}

// =============================================
// CONECTAR BOTONES
// =============================================

function connectControls(){
  if($("step")){
    $("step").addEventListener("click",advanceMonth);
  }

  if($("auto")){
    $("auto").addEventListener("click",startAuto);
  }

  if($("stop")){
    $("stop").addEventListener("click",stopAuto);
  }

  if($("report")){
    $("report").addEventListener("click",()=>{
      renderReport();

      if($("report-archive")){
        $("report-archive").scrollIntoView({
          behavior:"smooth",
          block:"nearest"
        });
      }
    });
  }

  if($("reset")){
    $("reset").addEventListener("click",resetGame);
  }

  if($("export")){
    $("export").addEventListener("click",exportGame);
  }

  if($("import")){
    $("import").addEventListener("click",()=>{
      if($("import-file")){
        $("import-file").click();
      }
    });
  }

  if($("import-file")){
    $("import-file").addEventListener("change",e=>{
      importGame(e.target.files[0]);
      e.target.value="";
    });
  }

  if($("step")){
    $("step").textContent="Avanzar un mes";
  }

  if($("auto")){
    $("auto").textContent="Automático";
  }

  window.addEventListener("resize",()=>{
    drawChart();

    if(worldMap){
      worldMap.invalidateSize();
    }
  });
}

// =============================================
// INICIAR APLICACIÓN
// =============================================

function startApplication(){
  try{
    game=loadGame();

    connectControls();
    saveGame();
    render();

    // Inicializar el mapa después de cargar la interfaz.
    renderWorldMap();

    console.log("Las Siete Civilizaciones se ha iniciado correctamente.");

  }catch(error){
    console.error("Error al iniciar la aplicación:",error);

    const eventBox=$("event");

    if(eventBox){
      eventBox.classList.remove("hidden");
      eventBox.textContent=
        "Se ha producido un error al iniciar la simulación. Consulta la consola del navegador.";
    }
  }
}

startApplication();

// =============================================
// SERVICE WORKER
// =============================================

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>{
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error=>{
        console.error(
          "Error al registrar la aplicación:",
          error
        );
      });
  });
}
