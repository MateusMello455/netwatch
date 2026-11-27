/**
 * NetWatch Backend
 * Aluno: Mateus Nascimento de Mello - 25101250
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const statusRoutes = require('./routes/status');
const metricsRoutes = require('./routes/metrics');
const alertsRoutes = require('./routes/alerts');
const { startCollector } = require('./services/collector');
const { startAlertEngine } = require('./services/alerts');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Rotas
app.use('/api/status', statusRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/alerts', alertsRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'netwatch-backend',
    demoMode: process.env.DEMO_MODE === 'true',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'NetWatch API',
    version: '1.0.0',
    author: 'Mateus Nascimento de Mello',
    endpoints: [
      'GET /api/health',
      'GET /api/status',
      'GET /api/metrics/:service',
      'GET /api/alerts',
      'POST /api/check/:service'
    ]
  });
});

// Sobe o coletor e o motor de alertas
startCollector();
startAlertEngine();

app.listen(PORT, () => {
  console.log(`[NetWatch] Backend rodando na porta ${PORT}`);
  console.log(`[NetWatch] DEMO_MODE = ${process.env.DEMO_MODE}`);
});
