const express = require('express');
const {
  analyzeApplication,
  matchApplicationRequirements,
} = require('../controllers/aiController');

const router = express.Router();

router.post('/:id/analyze', analyzeApplication);
router.post('/:id/match', matchApplicationRequirements);

module.exports = router;
