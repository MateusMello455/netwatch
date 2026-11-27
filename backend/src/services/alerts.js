/**
 * Motor de alertas do NetWatch
 * Níveis: green (ok) | yellow (atenção) | red (crítico)
 */

const nodemailer = require('nodemailer');
const { getCurrentState } = require('./demoData');

// Histórico simples em memória (últimos 100 alertas)
const alertHistory = [];
const currentLevels = {
  web: 'green',
  database: 'green',
  dns: 'green',
  smtp: 'green'
};

// Limiares usados no projeto
const thresholds = {
  web: {
    yellow: { latency: 300, errorRate: 5 },
    red: { latency: 800, errorRate: 15, down: true }
  },
  database: {
    yellow: { errorRate: 3, slowQueries: 10 },
    red: { errorRate: 10, slowQueries: 30, down: true }
  },
  dns: {
    yellow: { responseTime: 50, errorRate: 5 },
    red: { responseTime: 150, errorRate: 20, down: true }
  },
  smtp: {
    yellow: { queueLength: 50, deliveryRate: 95 },
    red: { queueLength: 500, deliveryRate: 85, down: true }
  }
};

function evaluateLevel(service, metrics) {
  if (!metrics.up) return 'red';

  const t = thresholds[service];

  if (service === 'web') {
    if (metrics.latency >= t.red.latency || metrics.errorRate >= t.red.errorRate) return 'red';
    if (metrics.latency >= t.yellow.latency || metrics.errorRate >= t.yellow.errorRate) return 'yellow';
  }
  if (service === 'database') {
    if (metrics.errorRate >= t.red.errorRate || metrics.slowQueries >= t.red.slowQueries) return 'red';
    if (metrics.errorRate >= t.yellow.errorRate || metrics.slowQueries >= t.yellow.slowQueries) return 'yellow';
  }
  if (service === 'dns') {
    if (metrics.responseTime >= t.red.responseTime || metrics.errorRate >= t.red.errorRate) return 'red';
    if (metrics.responseTime >= t.yellow.responseTime || metrics.errorRate >= t.yellow.errorRate) return 'yellow';
  }
  if (service === 'smtp') {
    if (metrics.queueLength >= t.red.queueLength || metrics.deliveryRate <= t.red.deliveryRate) return 'red';
    if (metrics.queueLength >= t.yellow.queueLength || metrics.deliveryRate <= t.yellow.deliveryRate) return 'yellow';
  }

  return 'green';
}

async function sendEmail(alert) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log(`[Alerta] (e-mail desativado) ${alert.level.toUpperCase()} - ${alert.service}: ${alert.message}`);
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'netwatch@local',
      to: process.env.ALERT_TO,
      subject: `[NetWatch] ${alert.level.toUpperCase()} – ${alert.service}`,
      text: `${alert.message}\n\nHorário: ${alert.timestamp}\nValor: ${alert.value}\nVer dashboard: http://localhost:3000`
    });

    console.log(`[Alerta] E-mail enviado: ${alert.service} (${alert.level})`);
  } catch (err) {
    console.error('[Alerta] Falha ao enviar e-mail:', err.message);
  }
}

function registerAlert(service, level, message, value) {
  const alert = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    service,
    level,
    message,
    value,
    timestamp: new Date().toISOString()
  };

  alertHistory.unshift(alert);
  if (alertHistory.length > 100) alertHistory.pop();

  // Só notifica quando o nível piora (ou quando entra em vermelho)
  if (level === 'red' || (level === 'yellow' && currentLevels[service] === 'green')) {
    sendEmail(alert);
  }

  currentLevels[service] = level;
  return alert;
}

function checkAll() {
  const state = getCurrentState();

  for (const service of Object.keys(state)) {
    const metrics = state[service];
    const level = evaluateLevel(service, metrics);

    if (level !== currentLevels[service]) {
      let message = '';
      let value = '';

      if (!metrics.up) {
        message = `${service} está INDISPONÍVEL`;
        value = 'DOWN';
      } else if (level === 'yellow') {
        message = `${service} em estado de atenção`;
        value = JSON.stringify(metrics);
      } else if (level === 'red') {
        message = `${service} em estado CRÍTICO`;
        value = JSON.stringify(metrics);
      } else {
        message = `${service} voltou ao normal`;
        value = 'OK';
      }

      registerAlert(service, level, message, value);
    } else {
      currentLevels[service] = level;
    }
  }
}

function startAlertEngine() {
  const interval = (Number(process.env.CHECK_INTERVAL) || 30) * 1000;
  console.log(`[NetWatch] Motor de alertas iniciado (intervalo ${interval / 1000}s)`);
  setInterval(checkAll, interval);
  // primeira checagem rápida
  setTimeout(checkAll, 5000);
}

function getAlerts(limit = 50) {
  return alertHistory.slice(0, limit);
}

function getCurrentLevels() {
  return { ...currentLevels };
}

module.exports = { startAlertEngine, getAlerts, getCurrentLevels, checkAll };
