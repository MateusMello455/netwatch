const express = require('express');
const router = express.Router();
const { getHistory, getAllHistory } = require('../services/collector');
const { checkAll } = require('../services/alerts');

router.get('/:service', (req, res) => {
  const service = req.params.service.toLowerCase();
  const data = getHistory(service);

  if (!data.length && !['web', 'database', 'dns', 'smtp'].includes(service)) {
    return res.status(404).json({ error: 'Serviço não encontrado' });
  }

  res.json({
    service,
    points: data
  });
});

router.get('/', (req, res) => {
  res.json(getAllHistory());
});

// Força uma verificação imediata
router.post('/check/:service', (req, res) => {
  checkAll();
  res.json({ ok: true, message: `Verificação forçada para ${req.params.service}` });
});

module.exports = router;
