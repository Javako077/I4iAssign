const mongoose = require('mongoose');
const Application = require('../models/Application');
const { extractApplicationDetails } = require('../services/aiService');
const {
  ALL_DECISION_FILTERS,
  ALL_AI_STATUSES,
  normalizeEmail,
  extractLiteralEmail,
  refreshDuplicatesForEmail,
} = require('../utils/duplicateChecker');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function computeDashboardStats() {
  const [total, waitingForReview, takeForward, askFirst, hold, rejected, duplicates, aiFailed] =
    await Promise.all([
      Application.countDocuments({}),
      Application.countDocuments({ reviewDecision: 'Pending Review' }),
      Application.countDocuments({ reviewDecision: 'Take Forward' }),
      Application.countDocuments({ reviewDecision: 'Ask First' }),
      Application.countDocuments({ reviewDecision: 'Hold' }),
      Application.countDocuments({ reviewDecision: 'Reject' }),
      Application.countDocuments({ isDuplicate: true }),
      Application.countDocuments({ aiAnalysisStatus: 'Failed' }),
    ]);

  return {
    total,
    waitingForReview,
    takeForward,
    askFirst,
    hold,
    rejected,
    duplicates,
    aiFailed,
  };
}

/**
 * POST /api/applications
 * Saves raw application text first, then runs Gemini AI extraction safely.
 */
async function createApplication(req, res, next) {
  try {
    const { originalText } = req.body || {};

    if (typeof originalText !== 'string' || originalText.trim().length === 0) {
      return res.status(400).json({
        message: 'Please paste the applicant text before submitting.',
      });
    }

    const trimmedText = originalText.trim();

    if (trimmedText.length < 10) {
      return res.status(400).json({
        message: 'Application text is too short. Please provide at least 10 characters.',
      });
    }

    if (trimmedText.length > 50000) {
      return res.status(400).json({
        message: 'Application text cannot exceed 50,000 characters.',
      });
    }

    // 1. Always persist original text immediately so nothing is ever lost.
    const application = await Application.create({
      originalText: trimmedText,
      aiAnalysisStatus: 'Pending',
      reviewDecision: 'Pending Review',
    });

    let aiAvailable = true;
    let message = 'Application saved and analyzed successfully.';

    // 2. Run Gemini extraction. If it fails, keep the saved record intact.
    try {
      const extracted = await extractApplicationDetails(trimmedText);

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
    } catch (aiErr) {
      aiAvailable = false;
      message = 'Application saved, but AI analysis is currently unavailable.';

      // Safe fallback: extract literal email address solely for duplicate detection
      const fallbackEmail = extractLiteralEmail(trimmedText);
      const fallbackNormalized = normalizeEmail(fallbackEmail);

      application.email = fallbackNormalized ? fallbackEmail : null;
      application.normalizedEmail = fallbackNormalized;
      application.aiAnalysisStatus = 'Failed';
      application.aiAnalysisError = aiErr.message || 'AI analysis is currently unavailable.';
      await application.save();
    }

    // 3. Check duplicates using normalized email (never auto-deletes or rejects).
    if (application.normalizedEmail) {
      await refreshDuplicatesForEmail(Application, application.normalizedEmail);
    }

    const updatedApplication = await Application.findById(application._id).populate(
      'duplicateOf',
      '_id candidateName email createdAt reviewDecision'
    );

    return res.status(201).json({
      message,
      aiAvailable,
      application: updatedApplication,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/applications
 * Supports search, decision, duplicate, aiStatus, and sort query parameters.
 */
async function getApplications(req, res, next) {
  try {
    const { search, decision, duplicate, aiStatus, sort = 'newest' } = req.query;

    const filter = {};

    if (typeof search === 'string' && search.trim().length > 0) {
      const safePattern = new RegExp(escapeRegex(search.trim().slice(0, 120)), 'i');
      filter.$or = [
        { candidateName: safePattern },
        { email: safePattern },
        { aiSummary: safePattern },
        { skills: safePattern },
        { originalText: safePattern },
      ];
    }

    if (typeof decision === 'string' && decision !== 'all' && ALL_DECISION_FILTERS.includes(decision)) {
      filter.reviewDecision = decision;
    }

    if (duplicate === 'true') {
      filter.isDuplicate = true;
    } else if (duplicate === 'false') {
      filter.isDuplicate = false;
    }

    if (typeof aiStatus === 'string' && aiStatus !== 'all' && ALL_AI_STATUSES.includes(aiStatus)) {
      filter.aiAnalysisStatus = aiStatus;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'name') {
      sortOption = { candidateName: 1, createdAt: -1 };
    }

    const [applications, stats] = await Promise.all([
      Application.find(filter)
        .sort(sortOption)
        .select('-originalText')
        .lean(),
      computeDashboardStats(),
    ]);

    return res.json({
      applications,
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/applications/:id
 * Returns full application details plus any related applications sharing the same email.
 */
async function getApplicationById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }

    const application = await Application.findById(id)
      .populate('duplicateOf', '_id candidateName email createdAt reviewDecision isDuplicate')
      .lean();

    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    let relatedDuplicates = [];
    if (application.normalizedEmail) {
      relatedDuplicates = await Application.find({
        normalizedEmail: application.normalizedEmail,
        _id: { $ne: application._id },
      })
        .sort({ createdAt: 1 })
        .select('_id candidateName email createdAt reviewDecision isDuplicate')
        .lean();
    }

    return res.json({
      application,
      relatedDuplicates,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/applications/:id
 * Manually deletes an application and refreshes duplicate flags for matching emails.
 */
async function deleteApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }

    const deleted = await Application.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (deleted.normalizedEmail) {
      await refreshDuplicatesForEmail(Application, deleted.normalizedEmail);
    }

    return res.json({
      message: 'Application deleted successfully.',
      deletedId: deleted._id,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createApplication,
  getApplications,
  getApplicationById,
  deleteApplication,
};
