const express = require('express');
const router = express.Router();
const retrainController = require('../controllers/retrainController');

router.post('/', (req, res) => {
  // placeholder; server.js handles uploads directly
  res.status(200).json({ message: 'use /retrain on server root' });
});

module.exports = router;
