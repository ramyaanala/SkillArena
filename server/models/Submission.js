const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Contest reference is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enrollment',
      default: null,
    },
    taskType: {
      type: String,
      enum: ['QUIZ', 'CODING', 'TEMPLATE'],
      required: true,
    },
    status: {
      type: String,
      enum: ['STARTED', 'SUBMITTED', 'GRADED'],
      default: 'STARTED',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    timeTakenSeconds: {
      type: Number,
      default: null,
    },
    score: {
      type: Number,
      default: null,
    },
    maxPossibleScore: {
      type: Number,
      default: null,
    },
    submissionData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate submission attempts for the same contest by the same user
submissionSchema.index({ contest: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
