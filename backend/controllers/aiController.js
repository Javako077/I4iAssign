const mongoose = require('mongoose');
const Application = require('../models/Application');
const { extractApplicationDetails, matchRequirements } = require('../services/aiService');
const { parseRequirements, refreshDuplicatesForEmail } = require('../utils/duplicateChecker');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * POST /api/applications/:id/analyze
 * Retries Gemini AI extraction on an existing application's original text.
 */
async function analyzeApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    const previousEmail = application.normalizedEmail;

    try {
      const extracted = await extractApplicationDetails(application.originalText);

      application.candidateName = extracted.candidateName;
      application.email = extracted.email;
      application.normalizedEmail = extracted.normalizedEmail;
      application.skills = extracted.skills;
      application.links = extracted.links;
      application.availability = extracted.availability;
      application.aiSummary = extracted.aiSummary;
      application.aiAnalysisStatus = 'Completed';
      application.aiAnalysisError = null;
      application.aiAnalyzedAt = new Date();
      await application.save();

      const emailsToRefresh = new Set(
        [previousEmail, application.normalizedEmail].filter(Boolean)
      );
      for (const email of emailsToRefresh) {
        await refreshDuplicatesForEmail(Application, email);
      }

      const refreshed = await Application.findById(id).populate(
        'duplicateOf',
        '_id candidateName email createdAt reviewDecision isDuplicate'
      );

      return res.json({
        message: 'AI analysis completed successfully.',
        application: refreshed,
      });
    } catch (aiErr) {
      application.aiAnalysisStatus = 'Failed';
      application.aiAnalysisError = aiErr.message || 'AI analysis is currently unavailable.';
      await application.save();

      const fallbackDoc = await Application.findById(id).populate(
        'duplicateOf',
        '_id candidateName email createdAt reviewDecision isDuplicate'
      );

      return res.status(503).json({
        message: 'AI analysis is currently unavailable. Please try again later.',
        application: fallbackDoc,
      });
    }
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/applications/:id/match
 * Evaluates reviewer-supplied job requirements against the original application text
 * with server-side verbatim evidence quote verification.
 */
async function matchApplicationRequirements(req, res, next) {
  try {
    const { id } = req.params;
    const { requirements } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }

    if (typeof requirements !== 'string' || requirements.trim().length === 0) {
      return res.status(400).json({
        message: 'Please enter at least one job requirement (one per line).',
      });
    }

    if (requirements.length > 10000) {
      return res.status(400).json({
        message: 'Job requirements text cannot exceed 10,000 characters.',
      });
    }

    const parsedList = parseRequirements(requirements);
    if (parsedList.length === 0) {
      return res.status(400).json({
        message: 'Please enter at least one valid job requirement.',
      });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    // Preserve reviewer's requirements text even if AI is temporarily down
    application.jobRequirements = requirements.trim();

    try {
      const results = await matchRequirements(application.originalText, parsedList);

      application.requirementMatches = results;
      application.requirementMatchStatus = 'Completed';
      application.requirementMatchError = null;
      application.requirementMatchedAt = new Date();
      await application.save();

      const refreshed = await Application.findById(id).populate(
        'duplicateOf',
        '_id candidateName email createdAt reviewDecision isDuplicate'
      );

      return res.json({
        message: 'Requirement matching completed successfully.',
        application: refreshed,
      });
    } catch (aiErr) {
      application.requirementMatchStatus = 'Failed';
      application.requirementMatchError =
        aiErr.message || 'Requirement matching is currently unavailable.';
      await application.save();

      const fallbackDoc = await Application.findById(id).populate(
        'duplicateOf',
        '_id candidateName email createdAt reviewDecision isDuplicate'
      );

      return res.status(503).json({
        message: 'Requirement matching is currently unavailable. Please try again later.',
        application: fallbackDoc,
      });
    }
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  analyzeApplication,
  matchApplicationRequirements,
};
