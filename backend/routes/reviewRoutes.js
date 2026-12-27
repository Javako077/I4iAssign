const express = require('express');
const { updateDecision } = require('../controllers/reviewController');

const router = express.Router();

router.patch('/:id/decision', updateDecision);

module.exports = router;
