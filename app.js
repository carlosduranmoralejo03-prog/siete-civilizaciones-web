
"use strict";

// =============================================
// LAS SIETE CIVILIZACIONES
// Motor local de simulación 2026-2126
// Versión 2: evolución reproducible y eventos
// =============================================

const SAVE_KEY = "siete-civilizaciones-partida-v1";

const COLORS = [
  "#e8c36b",
  "#e87979",
  "#83a9e8",
  "#79d5b2",
  "#c59be8",
  "#f0a66c",
  "#80c9df"
];

const AGENTS = [
  {
    key: "monarchy",
    name: "Monarquía absoluta",
    title: "La Corona",
    description: "Autoridad concentrada en el monarca y reformas dirigidas desde la Corona.",
    priorities: [0.58, 0.42, 0.55, 0.28, 0.45],
    tax: 0.27,
    spending: 0.52,
    market: 0.48,
    coordination: 0.72
  },
  {
    key: "fascist",
    name: "Dictadura fascista",
    title: "El Estado",
    description: "Régimen autoritario ultranacionalista y corporativista.",
    priorities: [0.62, 0.36, 0.43, 0.08, 0.30],
    tax: 0.30,
    spending: 0.48,
    market: 0.52,
    coordination: 0.82
  },
  {
    key: "communist",
    name: "Dictadura comunista",
    title: "El Partido",
    description: "Partido único y planificación central con predominio de la propiedad estatal.",
    priorities: [0.48, 0.76, 0.78, 0.12, 0.55],
    tax: 0.42,
    spending: 0.82,
    market: 0.18,
    coordination: 0.90
  },
  {
    key: "athens",
    name: "Democracia ateniense",
    title: "La Asamblea",
    description: "Democracia directa adaptada a una ciudadanía universal moderna.",
    priorities: [0.54, 0.66, 0.68, 0.82, 0.56],
    tax: 0.34,
    spending: 0.68,
    market: 0.52,
    coordination: 0.58
  },
  {
    key: "anarchy",
    name: "Anarquía federativa",
    title: "Las comunidades",
    description: "Cooperación voluntaria, ayuda mutua y federaciones sin Estado central coercitivo.",
    priorities: [0.50, 0.68, 0.60, 0.88, 0.68],
    tax: 0.18,
    spending: 0.42,
    market: 0.58,
    coordination: 0.36
  },
  {
    key: "capitalism",
    name: "Capitalismo",
    title: "El gobierno y el mercado",
    description: "Propiedad privada, competencia y mercados con regulación e instituciones públicas.",
    priorities: [0.78, 0.42, 0.48, 0.68, 0.45],
    tax: 0.24,
    spending: 0.45,
    market: 0.82,
    coordination: 0.56
  },
  {
    key: "neoliberal",
    name: "Neoliberalismo",
    title: "El gobierno liberalizador",
    description: "Mercados abiertos, liberalización y menor provisión económica directa del Estado.",
    priorities: [0.82, 0.30, 0.36, 0.70, 0.42],
    tax: 0.17,
    spending: 0.32,
    market: 0.92,
    coordination: 0.48
  }
];

const EVENTS = [
  {
    year: 10,
    title: "Transformación tecnológica",
    description: "Una nueva ola de innovación modifica la economía mundial."
  },
  {
    year: 20,
    title: "Crisis económica internacional",
    description: "Una crisis comercial afecta a las siete sociedades."
  },
  {
    year: 35,
    title: "Avances médicos",
    description: "Los descubrimientos médicos abren nuevas posibilidades."
  },
  {
    year: 50,
    title: "Crisis climática",
    description: "Los problemas ambientales exigen nuevas respuestas."
  },
  {
    year: 65,
    title: "Revolución tecnológica",
    description: "La automatización transforma el trabajo y la producción."
  },
  {
    year: 80,
    title: "Tensión internacional",
    description: "Aumentan las tensiones diplomáticas entre sociedades."
  },
  {
    year: 90,
    title: "Nueva etapa histórica",
    description: "Las sociedades afrontan los últimos años de la simulación."
  }
];

const START = {
  population: 1000000,
  economy: 50,
  wellbeing: 50,
  freedom: 50,
  stability: 60,
  education: 70,
  health: 75,
  equality: 50,
  innovation: 40,
  sustainability: 55,
  debt: 40,
  employment: 92,
  legitimacy: 55,
  gdp_per_capita: 25000,
  technology: 35,
  trade_volume: 2.5,
  trade_balance: 0
};

const $ = id => document.getElementById(id);

let game;
let selected = "monarchy";
let timer = null;

// =============================================
// UTILIDADES
// =============================================

function clamp(value, min = 0, max = 100) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.max(min, Math.min(max, number));
}

function round(value, digits = 1) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;

  const factor = Math.pow(10, digits);
  return Math.round(number * factor) / factor;
}

function deterministicShock(key, year, amplitude, salt = 0) {
  let hash = year * 374761393 + salt * 668265263;

  for (let i = 0; i < key.length; i++) {
    hash = Math.imul(hash ^ key.charCodeAt(i), 2654435761);
  }

  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash = (hash ^ (hash >>> 16)) >>> 0;

  const normalized = hash / 4294967295;

  return (normalized * 2 - 1) * amplitude;
}

function formatNumber(value) {
  return new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 0
  }).format(value || 0);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function calendarYear(offset) {
  return 2026 + offset;
}

// =============================================
// CREAR UNA PARTIDA NUEVA
// =============================================

function createSociety(agent) {
  return {
    key: agent.key,
    name: agent.name,
    title: agent.title,
    description: agent.description,
    ...clone(START),
    gdp: 25,
    tax_revenue: 6.75,
    public_spending_amount: 3.25,
    budget_balance: 3.5,
    interest_payments: 0.35,
    birth_rate: 14,
    death_rate: 8,
    migration_rate: 0,
    research_spending: 0.5,
    policy: null
  };
}

function newGame() {
  const societies = {};

  AGENTS.forEach(agent => {
    societies[agent.key] = createSociety(agent);
  });

  const diplomacy = {};

  AGENTS.forEach(agent => {
    diplomacy[agent.key] = {};

    AGENTS.forEach(other => {
      if (agent.key !== other.key) {
        diplomacy[agent.key][other.key] = 10;
      }
    });
  });

  return {
    year: 0,
    max_year: 100,
    societies,
    diplomacy,
    history: [],
    recent: [],
    event: null,
    report: null
  };
}

// =============================================
// VALIDAR Y REPARAR PARTIDAS
// =============================================

function normalizeGame(saved) {
  const fresh = newGame();

  if (
    !saved ||
    typeof saved.year !== "number" ||
    saved.year < 0 ||
    saved.year > 100 ||
    !saved.societies
  ) {
    return fresh;
  }

  fresh.year = saved.year;
  fresh.history = Array.isArray(saved.history) ? saved.history : [];
  fresh.recent = Array.isArray(saved.recent) ? saved.recent : [];
  fresh.event = saved.event || null;
  fresh.report = saved.report || null;

  AGENTS.forEach(agent => {
    const oldSociety = saved.societies[agent.key];

    if (!oldSociety) return;

    fresh.societies[agent.key] = {
      ...fresh.societies[agent.key],
      ...oldSociety
    };
  });

  if (saved.diplomacy) {
    AGENTS.forEach(agent => {
      AGENTS.forEach(other => {
        if (agent.key === other.key) return;

        const value = saved.diplomacy[agent.key]?.[other.key];

        if (Number.isFinite(Number(value))) {
          fresh.diplomacy[agent.key][other.key] = Number(value);
        }
      });
    });
  }

  return fresh;
}

// =============================================
// GUARDADO LOCAL
// =============================================

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  } catch (error) {
    console.error("No se pudo guardar la partida:", error);
  }
}

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);

    if (!saved) return newGame();

    return normalizeGame(JSON.parse(saved));
  } catch (error) {
    console.error("No se pudo cargar la partida:", error);
    return newGame();
  }
}

// =============================================
// POLÍTICAS DE LOS AGENTES
// =============================================

function choosePolicy(agent, state) {
  const p = agent.priorities;

  const crisis = Math.max(0, 60 - state.economy);
  const serviceGap = Math.max(0, 65 - state.health);
  const educationGap = Math.max(0, 70 - state.education);

  return {
    investment: round(
      0.35 + p[0] * 0.22 + Math.min(crisis, 30) * 0.004,
      3
    ),

    services: round(
      0.25 + p[2] * 0.32 + Math.min(serviceGap, 30) * 0.003,
      3
    ),

    education: round(
      0.25 + p[2] * 0.24 + Math.min(educationGap, 30) * 0.003,
      3
    ),

    green: round(0.18 + p[4] * 0.36, 3),
    redistribution: round(0.12 + p[1] * 0.38, 3),
    tax: agent.tax,
    public_spending: agent.spending,
    market: agent.market,
    coordination: agent.coordination
  };
}

// =============================================
// ACONTECIMIENTOS HISTÓRICOS
// =============================================

function applyEventEffects(event) {
  if (!event) return;

  AGENTS.forEach(agent => {
    const s = game.societies[agent.key];

    switch (event.year) {
      case 10:
        s.innovation = clamp(s.innovation + 0.6);
        s.technology = clamp(s.technology + 0.8);
        break;

      case 20:
        s.economy = clamp(s.economy - 1.2);
        s.employment = clamp(s.employment - 0.8);
        s.stability = clamp(s.stability - 0.4);
        break;

      case 35:
        s.health = clamp(s.health + 0.8);
        break;

      case 50:
        s.sustainability = clamp(s.sustainability - 1.4);
        s.economy = clamp(s.economy - 0.4);
        break;

      case 65:
        s.innovation = clamp(s.innovation + 1.2);
        s.technology = clamp(s.technology + 0.8);
        s.employment = clamp(s.employment - 0.5);
        break;

      case 80:
        s.stability = clamp(s.stability - 0.3);
        break;

      case 90:
        s.innovation = clamp(s.innovation + 0.5);
        s.technology = clamp(s.technology + 0.5);
        break;
    }

    s.wellbeing = round(
      (
        s.health +
        s.education +
        s.economy +
        s.equality +
        s.freedom +
        s.sustainability
      ) / 6
    );
  });
}

// =============================================
// AVANZAR UN AÑO
// =============================================

function advanceYear() {
  if (game.year >= game.max_year) {
    stopAuto();
    return;
  }

  game.year++;

  const globalEvent = EVENTS.find(
    event => event.year === game.year
  );

  game.event = globalEvent || null;

  AGENTS.forEach(agent => {
    const s = game.societies[agent.key];
    const policy = choosePolicy(agent, s);

    s.policy = policy;

    const shock = deterministicShock(
      agent.key,
      game.year,
      globalEvent ? 1.5 : 0.6,
      1
    );

    // -----------------------------------------
    // ECONOMÍA
    // -----------------------------------------

    const growth =
      0.45 +
      policy.investment * 1.8 +
      policy.market * 0.65 +
      policy.coordination * 0.35 -
      policy.tax * 0.65 -
      policy.public_spending * 0.25 +
      shock;

    s.economy = clamp(s.economy + growth);

    // -----------------------------------------
    // INNOVACIÓN Y TECNOLOGÍA
    // -----------------------------------------

    s.innovation = clamp(
      s.innovation +
      0.25 +
      policy.investment * 1.2 +
      policy.market * 0.35
    );

    s.technology = clamp(
      s.technology +
      0.2 +
      s.innovation * 0.012
    );

    // -----------------------------------------
    // EDUCACIÓN Y SANIDAD
    // -----------------------------------------

    s.education = clamp(
      s.education +
      0.12 +
      policy.education * 0.9
    );

    s.health = clamp(
      s.health +
      0.10 +
      policy.services * 0.8 +
      s.technology * 0.003
    );

    // -----------------------------------------
    // IGUALDAD
    // -----------------------------------------

    s.equality = clamp(
      s.equality +
      policy.redistribution * 0.65 -
      policy.market * 0.12 +
      deterministicShock(agent.key, game.year, 0.25, 2)
    );

    // -----------------------------------------
    // MEDIO AMBIENTE
    // -----------------------------------------

    s.sustainability = clamp(
      s.sustainability +
      policy.green * 0.7 -
      policy.investment * 0.08 +
      deterministicShock(agent.key, game.year, 0.15, 3)
    );

    // -----------------------------------------
    // LIBERTAD
    // -----------------------------------------

    const freedomChange = {
      monarchy: -0.10,
      fascist: -0.65,
      communist: -0.40,
      athens: 0.35,
      anarchy: 0.45,
      capitalism: 0.12,
      neoliberal: 0.08
    }[agent.key];

    s.freedom = clamp(s.freedom + freedomChange);

    // -----------------------------------------
    // ESTABILIDAD
    // -----------------------------------------

    s.stability = clamp(
      s.stability +
      policy.coordination * 0.25 -
      Math.max(0, 50 - s.economy) * 0.012 +
      deterministicShock(agent.key, game.year, 0.25, 4)
    );

    // -----------------------------------------
    // EMPLEO
    // -----------------------------------------

    s.employment = clamp(
      s.employment +
      policy.investment * 0.35 -
      (s.technology > 75 ? 0.12 : 0) +
      deterministicShock(agent.key, game.year, 0.25, 5)
    );

    // -----------------------------------------
    // DEUDA Y CUENTAS PÚBLICAS
    // -----------------------------------------

    s.tax_revenue = round(
      s.gdp * policy.tax,
      2
    );

    s.public_spending_amount = round(
      s.gdp * policy.public_spending * 0.13,
      2
    );

    s.interest_payments = round(
      s.debt * 0.008,
      2
    );

    s.budget_balance = round(
      s.tax_revenue -
      s.public_spending_amount -
      s.interest_payments,
      2
    );

    s.debt = clamp(
      s.debt - s.budget_balance * 0.08,
      0,
      200
    );

    // -----------------------------------------
    // PIB
    // -----------------------------------------

    const gdpGrowth = 1 + growth / 100;

    s.gdp_per_capita = Math.max(
      1000,
      s.gdp_per_capita * gdpGrowth
    );

    // -----------------------------------------
    // POBLACIÓN
    // -----------------------------------------

    s.birth_rate = Math.max(
      4,
      14 - s.health * 0.035
    );

    s.death_rate = Math.max(
      3,
      10 - s.health * 0.045
    );

    s.migration_rate = round(
      (s.economy - 50) * 0.015 +
      (s.wellbeing - 50) * 0.01,
      2
    );

    const populationChange =
      (
        s.birth_rate -
        s.death_rate +
        s.migration_rate
      ) / 1000;

    s.population = Math.max(
      100000,
      Math.round(
        s.population * (1 + populationChange)
      )
    );

    s.gdp = round(
      s.population * s.gdp_per_capita / 1000000000,
      2
    );

    // -----------------------------------------
    // BIENESTAR
    // -----------------------------------------

    s.wellbeing = round(
      (
        s.health +
        s.education +
        s.economy +
        s.equality +
        s.freedom +
        s.sustainability
      ) / 6
    );

    // -----------------------------------------
    // LEGITIMIDAD
    // -----------------------------------------

    s.legitimacy = clamp(
      s.legitimacy +
      (s.wellbeing - 50) * 0.015 +
      (s.stability - 50) * 0.008 -
      (agent.key === "fascist" ? 0.08 : 0)
    );

    // -----------------------------------------
    // COMERCIO
    // -----------------------------------------

    s.trade_volume = round(
      Math.max(
        0,
        s.trade_volume + policy.market * 0.04
      ),
      2
    );

    s.trade_balance = round(
      (policy.market - 0.5) * s.trade_volume,
      2
    );
  });

  // Aplicar el acontecimiento después de calcular
  // la evolución ordinaria de todas las sociedades.
  applyEventEffects(globalEvent);

  updateDiplomacy();

  // -------------------------------------------
  // GUARDAR FOTOGRAFÍA ANUAL
  // -------------------------------------------

  const snapshot = {
    year: game.year,
    societies: {}
  };

  AGENTS.forEach(agent => {
    const s = game.societies[agent.key];

    snapshot.societies[agent.key] = {
      wellbeing: s.wellbeing,
      economy: s.economy,
      freedom: s.freedom,
      stability: s.stability,
      population: s.population,
      gdp: s.gdp
    };
  });

  game.history.push(snapshot);

  if (game.history.length > 101) {
    game.history.shift();
  }

  const eventText = globalEvent
    ? globalEvent.title
    : `Año ${calendarYear(game.year)}`;

  game.recent.unshift({
    year: game.year,
    text: eventText
  });

  game.recent = game.recent.slice(0, 12);

  saveGame();
  render();
}

// =============================================
// DIPLOMACIA
// =============================================

function updateDiplomacy() {
  AGENTS.forEach((agent, index) => {
    AGENTS.slice(index + 1).forEach(other => {
      const a = game.societies[agent.key];
      const b = game.societies[other.key];

      const difference = Math.abs(
        a.wellbeing - b.wellbeing
      );

      let change = 0.3 - difference * 0.012;

      if (
        agent.key === "athens" ||
        other.key === "athens"
      ) {
        change += 0.05;
      }

      if (
        agent.key === "fascist" ||
        other.key === "fascist"
      ) {
        change -= 0.12;
      }

      const current =
        game.diplomacy[agent.key][other.key] ?? 10;

      const updated = clamp(
        current + change,
        -100,
        100
      );

      game.diplomacy[agent.key][other.key] = updated;
      game.diplomacy[other.key][agent.key] = updated;
    });
  });
}

// =============================================
// INFORMES
// =============================================

function generateReport() {
  const year = calendarYear(game.year);

  const rows = AGENTS.map(agent => {
    const s = game.societies[agent.key];

    return {
      name: agent.name,
      wellbeing: s.wellbeing,
      economy: s.economy,
      freedom: s.freedom,
      stability: s.stability,
      population: s.population,
      gdp: s.gdp,
      technology: s.technology,
      debt: s.debt
    };
  });

  rows.sort(
    (a, b) => b.wellbeing - a.wellbeing
  );

  game.report = {
    year,
    rows,
    leader: rows[0]
  };

  saveGame();
  renderReport();
}

// =============================================
// TARJETAS DE SOCIEDADES
// =============================================

function renderSocieties() {
  const container = $("societies");
  if (!container) return;

  container.innerHTML = AGENTS.map((agent, index) => {
    const s = game.societies[agent.key];
    const active = selected === agent.key ? "active" : "";

    return `
      <article class="society ${active}" data-key="${agent.key}">
        <div class="society-top">
          <span class="society-dot" style="background:${COLORS[index]}"></span>
          <h3>${escapeHTML(agent.name)}</h3>
        </div>

        <p>${escapeHTML(agent.description)}</p>

        <div class="metric">
          <span>Bienestar</span>
          <strong>${round(s.wellbeing)}</strong>
        </div>
        <div class="bar">
          <span style="width:${clamp(s.wellbeing)}%;background:${COLORS[index]}"></span>
        </div>

        <div class="metric">
          <span>Economía</span>
          <strong>${round(s.economy)}</strong>
        </div>
        <div class="bar">
          <span style="width:${clamp(s.economy)}%;background:${COLORS[index]}"></span>
        </div>

        <div class="metric">
          <span>Libertad</span>
          <strong>${round(s.freedom)}</strong>
        </div>
        <div class="bar">
          <span style="width:${clamp(s.freedom)}%;background:${COLORS[index]}"></span>
        </div>

        <small>Población: ${formatNumber(s.population)}</small>
      </article>
    `;
  }).join("");

  container.querySelectorAll(".society").forEach(card => {
    card.addEventListener("click", () => {
      selected = card.dataset.key;
      render();
    });
  });
}

// =============================================
// DETALLE Y GRÁFICO
// =============================================

function renderDetail() {
  const agent = AGENTS.find(
    item => item.key === selected
  );

  if ($("detail-title")) {
    $("detail-title").textContent =
      agent ? agent.name : "Comparación global";
  }

  if ($("detail-sub")) {
    $("detail-sub").textContent =
      agent
        ? agent.description
        : "Bienestar de las siete sociedades";
  }

  drawChart();
}

function drawChart() {
  const canvas = $("chart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth || 600;
  const height = 250;

  const ratio = window.devicePixelRatio || 1;

  canvas.width = width * ratio;
  canvas.height = height * ratio;

  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);

  const history = game.history;

  if (!history.length) {
    ctx.fillStyle = "#aab5c5";
    ctx.font = "14px sans-serif";
    ctx.fillText(
      "Avanza un año para empezar a mostrar la evolución.",
      12,
      35
    );
    return;
  }

  const padding = 30;
  const graphWidth = width - padding * 2;
  const graphHeight = height - padding * 2;

  ctx.strokeStyle = "rgba(180,190,210,0.18)";
  ctx.lineWidth = 1;

  [0, 25, 50, 75, 100].forEach(value => {
    const y = padding + graphHeight * (1 - value / 100);

    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  });

  const agentsToDraw = selected
    ? AGENTS.filter(agent => agent.key === selected)
    : AGENTS;

  agentsToDraw.forEach(agent => {
    const index = AGENTS.findIndex(
      item => item.key === agent.key
    );

    ctx.strokeStyle = COLORS[index];
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    history.forEach((snapshot, position) => {
      const value =
        snapshot.societies[agent.key].wellbeing;

      const x = padding + (
        history.length === 1
          ? 0
          : position / (history.length - 1) * graphWidth
      );

      const y = padding + graphHeight * (1 - value / 100);

      if (position === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();
  });

  ctx.fillStyle = "#aab5c5";
  ctx.font = "11px sans-serif";
  ctx.fillText("0", 8, height - padding + 4);
  ctx.fillText("100", 4, padding + 4);
}

// =============================================
// DIPLOMACIA EN PANTALLA
// =============================================

function renderDiplomacy() {
  const container = $("diplomacy");
  if (!container) return;

  let html = `
    <div class="diplomacy-table">
      <table>
        <thead>
          <tr>
            <th>Sociedad</th>
            ${AGENTS.map(agent =>
              `<th>${escapeHTML(agent.name.split(" ")[0])}</th>`
            ).join("")}
          </tr>
        </thead>
        <tbody>
  `;

  AGENTS.forEach(agent => {
    html += `<tr><th>${escapeHTML(agent.name)}</th>`;

    AGENTS.forEach(other => {
      if (agent.key === other.key) {
        html += "<td>—</td>";
      } else {
        const value = round(
          game.diplomacy[agent.key][other.key],
          0
        );

        html += `<td>${value}</td>`;
      }
    });

    html += "</tr>";
  });

  html += "</tbody></table></div>";

  container.innerHTML = html;
}

// =============================================
// HISTORIAL
// =============================================

function renderHistory() {
  const container = $("history");
  if (!container) return;

  if (!game.recent.length) {
    container.innerHTML =
      "<p>Aún no hay acontecimientos. Avanza el primer año.</p>";
    return;
  }

  container.innerHTML = game.recent.map(item => `
    <div class="history-item">
      <strong>${calendarYear(item.year)}</strong>
      <span>${escapeHTML(item.text)}</span>
    </div>
  `).join("");
}

// =============================================
// INFORME EN PANTALLA
// =============================================

function renderReport() {
  const subtitle = $("report-sub");
  const content = $("report-content");

  if (!subtitle || !content) return;

  if (!game.report) {
    subtitle.textContent = "Se genera al solicitarlo.";
    content.textContent =
      "Todavía no hay un informe generado.";
    return;
  }

  const report = game.report;

  subtitle.textContent =
    `Informe del año ${report.year}`;

  content.innerHTML = `
    <p>
      Sociedad con mayor bienestar:
      <strong>${escapeHTML(report.leader.name)}</strong>
      (${round(report.leader.wellbeing)} puntos).
    </p>

    <div class="report-table">
      <table>
        <thead>
          <tr>
            <th>Sociedad</th>
            <th>Bienestar</th>
            <th>Economía</th>
            <th>Libertad</th>
            <th>Estabilidad</th>
            <th>Población</th>
          </tr>
        </thead>
        <tbody>
          ${report.rows.map(row => `
            <tr>
              <td>${escapeHTML(row.name)}</td>
              <td>${round(row.wellbeing)}</td>
              <td>${round(row.economy)}</td>
              <td>${round(row.freedom)}</td>
              <td>${round(row.stability)}</td>
              <td>${formatNumber(row.population)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// =============================================
// INTERFAZ GENERAL
// =============================================

function render() {
  const year = calendarYear(game.year);

  if ($("year")) {
    $("year").textContent = year;
  }

  if ($("phase")) {
    $("phase").textContent =
      game.year >= game.max_year
        ? "Simulación finalizada"
        : `Año ${game.year} de ${game.max_year}`;
  }

  if ($("step")) {
    $("step").disabled =
      game.year >= game.max_year;
  }

  if ($("auto")) {
    $("auto").disabled =
      game.year >= game.max_year || timer !== null;
  }

  if ($("stop")) {
    $("stop").disabled = timer === null;
  }

  if ($("event")) {
    if (game.event) {
      $("event").classList.remove("hidden");

      $("event").innerHTML = `
        <strong>${escapeHTML(game.event.title)}</strong>
        <p>${escapeHTML(game.event.description)}</p>
      `;
    } else {
      $("event").classList.add("hidden");
      $("event").textContent = "";
    }
  }

  renderSocieties();
  renderDetail();
  renderDiplomacy();
  renderHistory();
  renderReport();
}

// =============================================
// MODO AUTOMÁTICO
// =============================================

function startAuto() {
  if (timer !== null || game.year >= game.max_year) {
    return;
  }

  timer = setInterval(() => {
    if (game.year >= game.max_year) {
      stopAuto();
      return;
    }

    advanceYear();
  }, 700);

  render();
}

function stopAuto() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }

  render();
}

// =============================================
// REINICIAR PARTIDA
// =============================================

function resetGame() {
  const confirmed = window.confirm(
    "¿Quieres reiniciar el mundo? Se perderá la partida actual guardada en este navegador."
  );

  if (!confirmed) return;

  stopAuto();

  game = newGame();
  selected = "monarchy";

  saveGame();
  render();
}

// =============================================
// EXPORTAR PARTIDA
// =============================================

function exportGame() {
  const data = JSON.stringify(game, null, 2);

  const blob = new Blob([data], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download =
    `siete-civilizaciones-${calendarYear(game.year)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =============================================
// IMPORTAR PARTIDA
// =============================================

function importGame(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      if (
        !imported ||
        typeof imported.year !== "number" ||
        imported.year < 0 ||
        imported.year > 100 ||
        !imported.societies ||
        !imported.diplomacy
      ) {
        throw new Error("Formato de partida no válido.");
      }

      for (const agent of AGENTS) {
        if (!imported.societies[agent.key]) {
          throw new Error("Faltan datos de una sociedad.");
        }
      }

      stopAuto();

      game = normalizeGame(imported);
      selected = "monarchy";

      saveGame();
      render();

      window.alert(
        "La partida se ha importado correctamente."
      );
    } catch (error) {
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

function connectControls() {
  if ($("step")) {
    $("step").addEventListener("click", advanceYear);
  }

  if ($("auto")) {
    $("auto").addEventListener("click", startAuto);
  }

  if ($("stop")) {
    $("stop").addEventListener("click", stopAuto);
  }

  if ($("report")) {
    $("report").addEventListener("click", generateReport);
  }

  if ($("reset")) {
    $("reset").addEventListener("click", resetGame);
  }

  if ($("export")) {
    $("export").addEventListener("click", exportGame);
  }

  if ($("import")) {
    $("import").addEventListener("click", () => {
      if ($("import-file")) {
        $("import-file").click();
      }
    });
  }

  if ($("import-file")) {
    $("import-file").addEventListener("change", event => {
      const file = event.target.files[0];

      importGame(file);
      event.target.value = "";
    });
  }

  window.addEventListener("resize", drawChart);
}

// =============================================
// INICIAR APLICACIÓN
// =============================================

game = loadGame();
connectControls();
saveGame();
render();

// =============================================
// FUNCIONAMIENTO SIN CONEXIÓN
// =============================================

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => {
        console.error(
          "Error al registrar la aplicación:",
          error
        );
      });
  });
}
