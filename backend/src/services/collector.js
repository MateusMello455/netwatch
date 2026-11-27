/**
 * Coletor de métricas
 * Em DEMO_MODE usa dados sintéticos.
 * Em produção poderia consultar Prometheus de verdade.
 */

const { nextMetrics, getCurrentState } = require('./demoData');

// Buffer simples das últimas leituras (para o front montar gráficos)
const history = {
  web: [],
  database: [],
  dns: [],
  smtp: []
};

const MAX_POINTS = 60; // ~30 min se o intervalo for 30s

function pushHistory(service, metrics) {
  const point = {
    ts: new Date().toISOString(),
    ...metrics
  };
  history[service].push(point);
  if (history[service].length > MAX_POINTS) {
    history[service].shift();
  }
}

function collectOnce() {
  if (process.env.DEMO_MODE === 'true') {
    const state = nextMetrics();
    for (const svc of Object.keys(state)) {
      pushHistory(svc, state[svc]);
    }
  } else {
    // Aqui entraria a consulta real ao Prometheus
    // Por enquanto só mantém o estado atual
    const state = getCurrentState();
    for (const svc of Object.keys(state)) {
      pushHistory(svc, state[svc]);
    }
  }
}

function startCollector() {
  const interval = (Number(process.env.CHECK_INTERVAL) || 30) * 1000;
  console.log(`[NetWatch] Coletor iniciado (intervalo ${interval / 1000}s)`);
  collectOnce();
  setInterval(collectOnce, interval);
}

function getHistory(service) {
  return history[service] || [];
}

function getAllHistory() {
  return history;
}

module.exports = { startCollector, getHistory, getAllHistory };
