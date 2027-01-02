const mongoose = require('mongoose');

const requirementMatchSchema = new mongoose.Schema(
  {
    requirement: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Met', 'Not Found', 'Unclear'],
      required: true,
    },
    evidence: {
      type: String,
      default: null,
      trim: true,
    },
    note: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    originalText: {
      type: String,
      required: [true, 'Application text is required'],
      trim: true,
      maxlength: [50000, 'Application text cannot exceed 50,000 characters'],
    },
    candidateName: {
      type: String,
      default: null,
      trim: true,
    },
    email: {
      type: String,
      default: null,
      trim: true,
    },
    normalizedEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      index: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    links: {
      portfolio: {
        type: [String],
        default: [],
      },
      github: {
        type: [String],
        default: [],
      },
      linkedin: {
        type: [String],
        default: [],
      },
    },
    availability: {
      type: String,
      default: null,
      trim: true,
    },
    aiSummary: {
      type: String,
      default: null,
      trim: true,
    },
    jobRequirements: {
      type: String,
      default: '',
    },
    requirementMatches: {
      type: [requirementMatchSchema],
      default: [],
    },
    isDuplicate: {
      type: Boolean,
      default: false,
      index: true,
    },
    duplicateOf: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
      },
    ],
    reviewDecision: {
      type: String,
      enum: ['Pending Review', 'Take Forward', 'Ask First', 'Hold', 'Reject'],
      default: 'Pending Review',
      index: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    aiAnalysisStatus: {
      type: String,
      enum: ['Pending', 'Completed', 'Failed'],
      default: 'Pending',
      index: true,
    },
    aiAnalysisError: {
      type: String,
      default: null,
    },
    aiAnalyzedAt: {
      type: Date,
      default: null,
    },
    requirementMatchStatus: {
      type: String,
      enum: ['Not Run', 'Completed', 'Failed'],
      default: 'Not Run',
    },
    requirementMatchError: {
      type: String,
      default: null,
    },
    requirementMatchedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Application', applicationSchema);
