const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');

router.post('/', (req, res) => {
  res.status(200).json({ message: 'use /test on server root' });
});

module.exports = router;
