const mongoose = require('mongoose');
const Application = require('../models/Application');
const { ALLOWED_DECISIONS } = require('../utils/duplicateChecker');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * PATCH /api/applications/:id/decision
 * Saves a manual human review decision. AI never calls or decides this.
 */
async function updateDecision(req, res, next) {
  try {
    const { id } = req.params;
    const { decision } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }

    if (!ALLOWED_DECISIONS.includes(decision)) {
      return res.status(400).json({
        message: `Invalid decision. Allowed values are: ${ALLOWED_DECISIONS.join(', ')}.`,
      });
    }

    const application = await Application.findByIdAndUpdate(
      id,
      {
        reviewDecision: decision,
        reviewedAt: new Date(),
      },
      { new: true, runValidators: true }
    ).populate('duplicateOf', '_id candidateName email createdAt reviewDecision isDuplicate');

    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    return res.json({
      message: `Decision updated to "${decision}".`,
      application,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  updateDecision,
};
