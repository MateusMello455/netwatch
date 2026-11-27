const express = require('express');
const router = express.Router();
const { getAlerts } = require('../services/alerts');

router.get('/', (req, res) => {
  const limit = Number(req.query.limit) || 50;
  const service = req.query.service;

  let list = getAlerts(limit);
  if (service) {
    list = list.filter(a => a.service === service.toLowerCase());
  }

  res.json({
    total: list.length,
    alerts: list
  });
});

module.exports = router;
