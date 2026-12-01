
"use strict";

// LAS SIETE CIVILIZACIONES
// Motor local: funciona en el navegador, sin Render ni servidor Python.

const $ = id => document.getElementById(id);
const SAVE_KEY = "siete-civilizaciones-partida-v1";

const COLORS = [
  "#e8c36b", "#e87979", "#83a9e8", "#79d5b2",
  "#c59be8", "#f0a66c", "#80c9df"
];

const AGENTS = [
  {
    key: "monarchy", name: "Monarquía absoluta",
    title: "La Corona",
    description: "Autoridad concentrada en el monarca; administración y reformas desde la Corona.",
    priorities: [.58,.42,.55,.28,.45],
    tax: .27, spending: .52, market: .48, coordination: .72
  },
  {
    key: "fascist", name: "Dictadura fascista",
    title: "El Estado",
    description: "Régimen autoritario ultranacionalista y corporativista.",
    priorities: [.62,.36,.43,.08,.30],
    tax: .30, spending: .48, market: .52, coordination: .82
  },
  {
    key: "communist", name: "Dictadura comunista",
    title: "El Partido",
    description: "Partido único y planificación central con propiedad estatal predominante.",
    priorities: [.48,.76,.78,.12,.55],
    tax: .42, spending: .82, market: .18, coordination: .90
  },
  {
    key: "athens", name: "Democracia ateniense",
    title: "La Asamblea",
    description: "Democracia directa moderna, con ciudadanía universal y cargos sujetos a control.",
    priorities: [.54,.66,.68,.82,.56],
    tax: .34, spending: .68, market: .52, coordination: .58
  },
  {
    key: "anarchy", name: "Anarquía federativa",
    title: "Las comunidades",
    description: "Cooperación voluntaria, ayuda mutua, cooperativas y federaciones.",
    priorities: [.50,.68,.60,.88,.68],
    tax: .18, spending: .42, market: .58, coordination: .36
  },
  {
    key: "capitalism", name: "Capitalismo",
    title: "El gobierno y el mercado",
    description: "Propiedad privada, competencia y mercados con regulación e instituciones públicas.",
    priorities: [.78,.42,.48,.68,.45],
    tax: .24, spending: .45, market: .82, coordination: .56
  },
  {
    key: "neoliberal", name: "Neoliberalismo",
    title: "El gobierno liberalizador",
    description: "Mercados abiertos, liberalización, privatizaciones y menor provisión económica directa.",
    priorities: [.82,.30,.36,.70,.42],
    tax: .17, spending: .32, market: .92, coordination: .48
  }
];

const EVENTS = {
  10: ["Crisis energética","Los costes energéticos aumentan en todo el mundo."],
  20: ["Recesión internacional","La demanda y el comercio mundial se contraen."],
  35: ["Revolución tecnológica","Una nueva ola tecnológica transforma la productividad."],
  50: ["Presión demográfica","Aumenta la presión sobre vivienda, empleo y servicios."],
  65: ["Escasez de recursos","Los recursos estratégicos se vuelven más difíciles de obtener."],
  80: ["Transición climática","Todas las sociedades deben acelerar su adaptación."],
  90: ["Cambio tecnológico","La automatización transforma el trabajo y la producción."]
};

const START = {
  population: 1000000,
  economy: 50, wellbeing: 50, freedom: 50, stability: 60,
  education: 70, health: 75, equality: 50, innovation: 40,
  sustainability: 55, debt: 40, employment: 92, legitimacy: 55,
  gdp_per_capita: 25000, gdp: 25,
  tax_revenue: 6.75, public_spending_amount: 3.25,
  budget_balance: 3.5, interest_payments: .35,
  tax_rate: .27, spending_rate: .13,
  trade_volume: 2.5, trade_balance: 0,
  birth_rate: 14, death_rate: 8, migration_rate: 0,
  research_spending: .5, technology: 35
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function clamp(v, lo=0, hi=100) {
  return Math.max(lo, Math.min(hi, Number(v) || 0));
}

function round(v, digits=3) {
  return Number(Number(v).toFixed(digits));
}

function initialGame() {
  const societies = AGENTS.map(a => ({
    key: a.key,
    name: a.name,
    title: a.title,
    description: a.description,
    state: clone(START),
    policy: {}
  }));

  const diplomacy = [];

  for (let i=0; i<AGENTS.length; i++) {
    for (let j=i+1; j<AGENTS.length; j++) {
      diplomacy.push({
        a: AGENTS[i].key,
        b: AGENTS[j].key,
        relation: 0,
        status: "Neutral"
      });
    }
  }

  return {
    year: 0,
    max_year: 100,
    societies,
    diplomacy,
    history: [{
      year: 0,
      society: "world",
      kind: "system",
      title: "Fundación",
      detail: "Las siete sociedades comienzan con condiciones iniciales idénticas."
    }],
    snapshots: []
  };
}

// GUARDADO LOCAL
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  } catch (error) {
    alert("No se pudo guardar la partida. Exporta una copia de seguridad.");
  }
}

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (!saved) return initialGame();

    const data = JSON.parse(saved);

    if (!data || !Array.isArray(data.societies) ||
        data.societies.length !== 7 ||
        !Array.isArray(data.diplomacy) ||
        !Array.isArray(data.history)) {
      return initialGame();
    }

    return data;
  } catch (error) {
    return initialGame();
  }
}

// MOTOR DE POLÍTICAS
function choosePolicy(agent, state) {
  const p = agent.priorities;
  const crisis = Math.max(0, 60-state.economy);
  const serviceGap = Math.max(0, 65-state.health);
  const educationGap = Math.max(0, 70-state.education);

  return {
    investment: round(.35+p[0]*.22+Math.min(crisis,30)*.004),
    services: round(.25+p[2]*.32+Math.min(serviceGap,30)*.003),
    education: round(.25+p[2]*.24+Math.min(educationGap,30)*.003),
    green: round(.18+p[4]*.36),
    redistribution: round(.12+p[1]*.38),
    tax: agent.tax,
    public_spending: agent.spending,
    market: agent.market,
    coordination: agent.coordination,
    priority_note: "Prioridades ideológicas ajustadas a los indicadores del año anterior."
  };
}

function addHistory(year, society, kind, title, detail) {
  game.history.push({year,society,kind,title,detail});
  if (game.history.length > 3000) game.history.shift();
}

// AVANZAR UN AÑO
function stepYear() {
  if (game.year >= 100) return;

  const year = game.year + 1;
  const current = clone(game.societies);
  const policies = {};

  for (const a of AGENTS) {
    const society = current.find(s => s.key === a.key);
    policies[a.key] = choosePolicy(a, society.state);
  }

  const event = EVENTS[year];

  for (const a of AGENTS) {
    const society = game.societies.find(s => s.key === a.key);
    const s = society.state;
    const p = policies[a.key];

    let shockEcon = 0;
    let shockStab = 0;

    if (event) {
      if (year === 10) shockEcon = -5*(1.1-p.green*.35);
      else if (year === 20) shockEcon = -6*(1.1-p.market*.20);
      else if (year === 35) shockEcon = 2+p.investment*2;
      else if (year === 50) shockStab = -2;
      else if (year === 65) shockEcon = -3*(1.1-p.green*.25);
      else if (year === 80) shockEcon = -2*(1.1-p.green*.45);
      else if (year === 90) shockEcon = 1.5+p.investment;
    }

    const growth =
      p.investment*2 +
      p.market*1.1 +
      p.coordination*.7 -
      p.tax*.7 -
      p.public_spending*.35 +
      shockEcon*.35 - .5;

    s.economy = clamp(s.economy+growth,0,150);

    s.innovation = clamp(
      s.innovation+p.investment*1.25+p.market*.55-.45
    );

    s.technology = clamp(
      s.technology+p.investment*.45+s.innovation*.008-.12
    );

    s.education = clamp(s.education+p.education*.9-.35);
    s.health = clamp(s.health+p.services*.75-.28);

    s.equality = clamp(
      s.equality+p.redistribution*.8-p.market*.25-.15
    );

    s.sustainability = clamp(
      s.sustainability+p.green*.85-p.investment*.22-.22
    );

    const libertyCost = {
      fascist: 1.15,
      communist: .85,
      monarchy: .55
    }[a.key] || 0;

    s.freedom = clamp(
      s.freedom+(a.priorities[3]-.48)*.55-libertyCost*.30
    );

    s.stability = clamp(
      s.stability+p.coordination*.55+
      (s.wellbeing-50)*.012+shockStab-.35
    );

    s.wellbeing = clamp(
      s.health*.22+s.education*.18+s.economy*.20+
      s.freedom*.16+s.equality*.14+s.sustainability*.10
    );

    let productivity =
      growth*.002+(s.technology-35)*.00015;

    if (s.debt > 80) {
      productivity -= (s.debt-80)*.00001;
    }

    s.gdp_per_capita = Math.max(
      1000, s.gdp_per_capita*(1+productivity)
    );

    s.gdp = round(
      s.population*s.gdp_per_capita/1000000000
    );

    const previousDebtStock = s.gdp*s.debt/100;

    const taxCompliance = clamp(
      .88+s.legitimacy*.0012,.88,.99
    );

    const taxRevenue = s.gdp*p.tax*taxCompliance;

    const spendingRate =
      .10+p.public_spending*.25+p.services*.04+
      p.education*.03+p.investment*.025+p.green*.015;

    let primarySpending = s.gdp*spendingRate;
    const researchSpending = s.gdp*p.investment*.02;
    primarySpending += researchSpending;

    const interestRate = Math.min(
      .05,.035+Math.max(0,s.debt-60)*.00025
    );

    const interestPayments = previousDebtStock*interestRate;
    const totalSpending = primarySpending+interestPayments;
    const budgetBalance = taxRevenue-totalSpending;

    const newDebtStock = Math.max(
      0,previousDebtStock-budgetBalance
    );

    s.debt = clamp(
      newDebtStock/Math.max(s.gdp,.001)*100,0,300
    );

    s.tax_rate = round(p.tax,4);
    s.spending_rate = round(
      primarySpending/Math.max(s.gdp,.001),4
    );
    s.tax_revenue = round(taxRevenue);
    s.public_spending_amount = round(totalSpending);
    s.budget_balance = round(budgetBalance);
    s.interest_payments = round(interestPayments);
    s.research_spending = round(researchSpending);

    s.employment = clamp(
      s.employment+(s.economy-50)*.012+
      p.investment*.15-.35,55,99
    );

    const relations = game.diplomacy
      .filter(d => d.a === a.key || d.b === a.key)
      .map(d => d.relation);

    const averageRelation = relations.length
      ? relations.reduce((x,y) => x+y,0)/relations.length
      : 0;

    const tradeFactor = Math.max(.1,1+averageRelation/100);

    s.trade_volume = round(
      s.gdp*.10*p.market*tradeFactor
    );

    s.trade_balance = round(
      s.trade_volume*(p.market-.5)*.20
    );

    s.birth_rate = clamp(
      14-(s.education-50)*.035-(s.economy-50)*.015,
      5,30
    );

    s.death_rate = clamp(
      8-(s.health-50)*.045,3,20
    );

    s.migration_rate = clamp(
      (s.wellbeing-50)*.08,-10,10
    );

    const populationGrowth =
      (s.birth_rate-s.death_rate+s.migration_rate)/1000;

    s.population = Math.max(
      1,Math.floor(s.population*(1+populationGrowth))
    );

    society.policy = p;

    addHistory(
      year,a.key,"decision","Plan anual",p.priority_note
    );

    addHistory(
      year,a.key,"result","Balance anual",
      "Economía, presupuesto, población, ciencia y bienestar actualizados."
    );
  }

  // RELACIONES DIPLOMÁTICAS
  for (let i=0; i<AGENTS.length; i++) {
    for (let j=i+1; j<AGENTS.length; j++) {
      const a = AGENTS[i];
      const b = AGENTS[j];

      const diff = a.priorities.reduce(
        (total,x,k) => total+Math.abs(x-b.priorities[k]),0
      )/5;

      const oldA = current.find(s => s.key===a.key).state;
      const oldB = current.find(s => s.key===b.key).state;

      const relation = clamp(
        50-diff*34+(oldA.economy+oldB.economy-100)*.04,
        -100,100
      );

      const status = relation>30
        ? "Alianza"
        : relation< -10 ? "Rivalidad" : "Neutral";

      const item = game.diplomacy.find(
        d => d.a===a.key && d.b===b.key
      );

      item.relation = round(relation);
      item.status = status;
    }
  }

  if (event) {
    addHistory(year,"world","event",event[0],event[1]);
  }

  game.year = year;

  game.snapshots.push({
    year,
    societies: game.societies.map(s => ({
      key:s.key,
      wellbeing:s.state.wellbeing
    }))
  });

  saveGame();
  render();
}

// FUNCIONES VISUALES
function fmt(n,d=1) {
  const v = Number(n);
  return Number.isFinite(v) ? v.toFixed(d) : "0";
}

function whole(n) {
  return Math.round(Number(n)||0).toLocaleString("es-ES");
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g,c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  })[c]);
}

function bar(label,value) {
  const n = Math.max(0,Math.min(100,Number(value)||0));

  return `<div class="metric">
    <span>${safe(label)}</span><b>${fmt(value)}</b>
  </div><div class="bar"><i style="width:${n}%"></i></div>`;
}

function render() {
  $("year").textContent = 2026+game.year;

  $("phase").textContent = game.year===0
    ? "Fundación"
    : game.year===100
      ? "Fin del experimento"
      : `Año ${game.year} de 100`;

  $("step").disabled = game.year>=100;

  const event = EVENTS[game.year];

  if (event) {
    $("event").classList.remove("hidden");
    $("event").innerHTML =
      `<strong>📢 ${safe(event[0])}</strong><div>${safe(event[1])}</div>`;
  } else {
    $("event").classList.add("hidden");
  }

  renderSocieties();
  renderDiplomacy();
  renderHistory();
  drawChart();
}

function renderSocieties() {
  $("societies").innerHTML = game.societies.map(s => {
    const v = s.state;

    return `<div class="society ${selected===s.key?"active":""}" data-key="${s.key}">
      <div class="leader">${safe(s.title)}</div>
      <h3>${safe(s.name)}</h3>
      <p>${safe(s.description)}</p>
      ${bar("Bienestar",v.wellbeing)}
      ${bar("Economía",v.economy/1.5)}
      ${bar("Tecnología",v.technology)}
      ${bar("Innovación",v.innovation)}
      <div class="metric"><span>Libertad</span><b>${fmt(v.freedom)}</b></div>
      <div class="metric"><span>Población</span><b>${whole(v.population)}</b></div>
      <div class="metric"><span>PIB (miles de millones)</span><b>${fmt(v.gdp,2)}</b></div>
      <div class="metric"><span>PIB por habitante</span><b>${whole(v.gdp_per_capita)}</b></div>
      <div class="metric"><span>Deuda (% del PIB)</span><b>${fmt(v.debt)}</b></div>
      <div class="metric"><span>Comercio</span><b>${fmt(v.trade_volume,2)}</b></div>
      <div class="metric"><span>Inversión científica</span><b>${fmt(v.research_spending,3)}</b></div>
      <div class="metric"><span>Natalidad</span><b>${fmt(v.birth_rate)}</b></div>
      <div class="metric"><span>Mortalidad</span><b>${fmt(v.death_rate)}</b></div>
      <div class="metric"><span>Migración</span><b>${fmt(v.migration_rate)}</b></div>
    </div>`;
  }).join("");

  document.querySelectorAll(".society").forEach(el => {
    el.onclick = () => {
      selected = el.dataset.key;
      const s = game.societies.find(x => x.key===selected);
      $("detail-title").textContent = s.name;
      $("detail-sub").textContent =
        "Evolución del bienestar · selecciona otra civilización para compararla";
      renderSocieties();
      drawChart();
    };
  });
}

function renderDiplomacy() {
  const lookup = Object.fromEntries(
    game.societies.map(s => [s.key,s.name])
  );

  $("diplomacy").innerHTML = game.diplomacy.map(d =>
    `<div class="relation">
      <b>${safe(lookup[d.a])} ↔ ${safe(lookup[d.b])}</b>
      <em>${safe(d.status)}</em> · afinidad ${fmt(d.relation)}
    </div>`
  ).join("");
}

function renderHistory() {
  $("history").innerHTML = game.history.slice(-14).reverse().map(h =>
    `<div class="entry">
      <time>${2026+h.year}</time>
      <b>${h.society==="world"?"Mundo":safe(
        AGENTS.find(a=>a.key===h.society)?.name || h.society
      )}</b>
      <div><strong>${safe(h.title)}</strong><br>
      <small>${safe(h.detail)}</small></div>
    </div>`
  ).join("");
}

function drawChart() {
  const canvas = $("chart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const w = Math.max(100,canvas.clientWidth);
  const h = 250;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = w*dpr;
  canvas.height = h*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);

  ctx.strokeStyle = "#2b3c53";
  ctx.fillStyle = "#91a2b9";
  ctx.font = "10px system-ui";

  for (let j=0;j<=4;j++) {
    const y = 12+j*(h-35)/4;
    ctx.beginPath();
    ctx.moveTo(32,y);
    ctx.lineTo(w-8,y);
    ctx.stroke();
    ctx.fillText(String(100-j*25),4,y+3);
  }

  const series = selected
    ? game.societies.filter(s=>s.key===selected)
    : game.societies;

  const history = [{
    year:0,
    societies:AGENTS.map(a=>({
      key:a.key,wellbeing:50
    }))
  },...game.snapshots];

  series.forEach(s => {
    const vals = history.map(x =>
      x.societies.find(z=>z.key===s.key)?.wellbeing ?? 50
    );

    ctx.strokeStyle = COLORS[
      game.societies.findIndex(z=>z.key===s.key)
    ];

    ctx.lineWidth = 2;
    ctx.beginPath();

    vals.forEach((v,i) => {
      const x = 35+(w-48)*(i/Math.max(1,vals.length-1));
      const y = 12+(100-v)/100*(h-35);
      i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    });

    ctx.stroke();
  });

  $("legend").innerHTML = series.map(s =>
    `<span style="--c:${COLORS[game.societies.findIndex(z=>z.key===s.key)]}">${safe(s.name)}</span>`
  ).join("");
}

// INFORME
function makeReport() {
  const decade = Math.floor(game.year/10)*10;

  const scores = game.societies.map(s => {
    const v = s.state;
    return {
      society:s.name,
      wellbeing:round(v.wellbeing,1),
      economy:round(v.economy,1),
      freedom:round(v.freedom,1),
      stability:round(v.stability,1),
      population:v.population,
      gdp:round(v.gdp,2),
      technology:round(v.technology,1),
      debt:round(v.debt,1),
      tax_revenue:round(v.tax_revenue,2),
      public_spending_amount:round(v.public_spending_amount,2),
      budget_balance:round(v.budget_balance,2)
    };
  });

  const histories = game.history.filter(
    h=>h.year>=Math.max(0,decade-9)&&h.year<=decade
  ).slice(-80);

  return {year:game.year,decade,scores,history:histories};
}

function showReport() {
  const r = makeReport();

  $("report-sub").textContent =
    `Año ${2026+r.year} · Informe del periodo ${2026+Math.max(0,r.decade-9)}–${2026+r.decade}`;

  const rows = r.scores.map(s =>
    `<tr>
      <td>${safe(s.society)}</td>
      <td>${s.wellbeing}</td>
      <td>${s.economy}</td>
      <td>${s.freedom}</td>
      <td>${s.stability}</td>
      <td>${whole(s.population)}</td>
      <td>${fmt(s.gdp,2)}</td>
      <td>${fmt(s.technology)}</td>
    </tr>`
  ).join("");

  $("report-content").innerHTML =
    `<table><thead><tr>
      <th>Sociedad</th><th>Bienestar</th><th>Economía</th>
      <th>Libertad</th><th>Estabilidad</th><th>Población</th>
      <th>PIB</th><th>Tecnología</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <p>PIB expresado en miles de millones de unidades monetarias simuladas. Los indicadores son escalas internas, no estadísticas reales.</p>`;
}

// CONTROLES
function stopAuto() {
  if (timer) clearInterval(timer);
  timer = null;
  $("auto").disabled = false;
  $("stop").disabled = true;
}

$("step").onclick = () => {
  stopAuto();
  stepYear();
};

$("auto").onclick = () => {
  if (timer || game.year>=100) return;

  $("auto").disabled = true;
  $("stop").disabled = false;

  timer = setInterval(() => {
    if (game.year>=100) {
      stopAuto();
      return;
    }
    stepYear();
    if (game.year>=100) stopAuto();
  },700);
};

$("stop").onclick = stopAuto;

$("reset").onclick = () => {
  if (!confirm("¿Empezar una partida nueva desde 2026? Se borrará la partida actual.")) {
    return;
  }

  stopAuto();
  game = initialGame();
  selected = null;

  $("detail-title").textContent = "Comparación global";
  $("detail-sub").textContent = "Bienestar de las siete sociedades";
  $("report-sub").textContent = "Se genera al solicitarlo";
  $("report-content").textContent = "Todavía no hay un informe generado.";

  saveGame();
  render();
};

$("report").onclick = showReport;

// COPIAS DE SEGURIDAD
$("export").onclick = () => {
  const blob = new Blob(
    [JSON.stringify(game,null,2)],
    {type:"application/json"}
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `siete-civilizaciones-ano-${game.year}.json`;
  link.click();
  URL.revokeObjectURL(url);
};

$("import").onclick = () => $("import-file").click();

$("import-file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());

    if (!Array.isArray(imported.societies) ||
        imported.societies.length!==7 ||
        !Array.isArray(imported.diplomacy) ||
        !Array.isArray(imported.history) ||
        !Number.isInteger(imported.year) ||
        imported.year<0 || imported.year>100) {
      throw new Error("Formato de partida no válido.");
    }

    if (!confirm("¿Quieres sustituir la partida actual por la copia seleccionada?")) {
      event.target.value = "";
      return;
    }

    stopAuto();
    game = imported;
    selected = null;
    saveGame();
    render();

    $("report-content").textContent =
      "Partida importada. Puedes generar un nuevo informe.";
  } catch (error) {
    alert("No se pudo importar: "+error.message);
  }

  event.target.value = "";
};

// AJUSTAR GRÁFICO AL TAMAÑO DE PANTALLA
window.addEventListener("resize",drawChart);

// INICIAR APLICACIÓN
let game = loadGame();
let selected = null;
let timer = null;

saveGame();
render();

// REGISTRAR FUNCIONAMIENTO SIN CONEXIÓN
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error(
        "Error al registrar la aplicación:", error
      ));
  });
}
