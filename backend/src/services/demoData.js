/**
 * Gerador de métricas sintéticas para o modo DEMO
 * Simula comportamento realista + falhas ocasionais
 */

const services = ['web', 'database', 'dns', 'smtp'];

// Estado interno (simula evolução ao longo do tempo)
const state = {
  web: { up: true, rps: 45, latency: 80, errorRate: 1.2, connections: 32 },
  database: { up: true, qps: 120, errorRate: 0.3, connections: 18, slowQueries: 2 },
  dns: { up: true, responseTime: 12, errorRate: 0.5, qps: 85 },
  smtp: { up: true, deliveryRate: 98.5, queueLength: 8, latency: 220, volumePerMin: 14 }
};

let tick = 0;

function randomWalk(value, min, max, step = 3) {
  const delta = (Math.random() - 0.5) * step * 2;
  return Math.max(min, Math.min(max, value + delta));
}

function maybeInjectFailure() {
  // A cada ~40 ticks tem chance de injetar uma falha temporária
  if (Math.random() < 0.025) {
    const target = services[Math.floor(Math.random() * services.length)];
    console.log(`[Demo] Injetando falha temporária em: ${target}`);
    state[target].up = false;

    // recupera depois de alguns ciclos
    setTimeout(() => {
      state[target].up = true;
      console.log(`[Demo] ${target} recuperado`);
    }, 45000 + Math.random() * 30000);
  }
}

function nextMetrics() {
  tick++;
  maybeInjectFailure();

  // Web
  if (state.web.up) {
    state.web.rps = randomWalk(state.web.rps, 10, 180, 8);
    state.web.latency = randomWalk(state.web.latency, 40, 450, 15);
    state.web.errorRate = randomWalk(state.web.errorRate, 0.1, 18, 0.8);
    state.web.connections = Math.round(randomWalk(state.web.connections, 5, 120, 6));
  }

  // Database
  if (state.database.up) {
    state.database.qps = randomWalk(state.database.qps, 30, 300, 12);
    state.database.errorRate = randomWalk(state.database.errorRate, 0, 8, 0.4);
    state.database.connections = Math.round(randomWalk(state.database.connections, 4, 80, 4));
    state.database.slowQueries = Math.max(0, Math.round(randomWalk(state.database.slowQueries, 0, 25, 1.5)));
  }

  // DNS
  if (state.dns.up) {
    state.dns.responseTime = randomWalk(state.dns.responseTime, 4, 120, 5);
    state.dns.errorRate = randomWalk(state.dns.errorRate, 0, 15, 0.6);
    state.dns.qps = randomWalk(state.dns.qps, 20, 200, 10);
  }

  // SMTP
  if (state.smtp.up) {
    state.smtp.deliveryRate = randomWalk(state.smtp.deliveryRate, 85, 99.8, 0.8);
    state.smtp.queueLength = Math.round(randomWalk(state.smtp.queueLength, 0, 600, 15));
    state.smtp.latency = randomWalk(state.smtp.latency, 100, 800, 25);
    state.smtp.volumePerMin = randomWalk(state.smtp.volumePerMin, 2, 60, 3);
  }

  return JSON.parse(JSON.stringify(state)); // clone
}

function getCurrentState() {
  return JSON.parse(JSON.stringify(state));
}

module.exports = { nextMetrics, getCurrentState, services };
