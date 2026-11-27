const express = require('express');
const router = express.Router();
const { getCurrentState } = require('../services/demoData');
const { getCurrentLevels } = require('../services/alerts');

router.get('/', (req, res) => {
  const metrics = getCurrentState();
  const levels = getCurrentLevels();

  const result = {};
  for (const svc of Object.keys(metrics)) {
    result[svc] = {
      level: levels[svc] || 'green',
      up: metrics[svc].up,
      metrics: metrics[svc]
    };
  }

  res.json({
    timestamp: new Date().toISOString(),
    services: result
  });
});

module.exports = router;
