const mongoose = require('mongoose');

const contestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a contest title'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a contest description'],
      trim: true,
    },
    taskType: {
      type: String,
      enum: ['QUIZ', 'CODING', 'TEMPLATE'],
      required: [true, 'Please specify the task type (QUIZ, CODING, or TEMPLATE)'],
    },
    entryFee: {
      type: Number,
      required: [true, 'Please specify the entry fee (can be 0 for free contests)'],
      min: [0, 'Entry fee cannot be negative'],
      default: 0,
    },
    prizePool: {
      type: Number,
      required: [true, 'Please specify the winning prize pool amount'],
      min: [0, 'Prize pool cannot be negative'],
      default: 0,
    },
    minEntries: {
      type: Number,
      required: [true, 'Please specify the minimum participant entries required'],
      min: [1, 'Minimum entries must be at least 1'],
      default: 5,
    },
    maxEntries: {
      type: Number,
      default: 50,
    },
    currentEntries: {
      type: Number,
      default: 0,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Please specify contest duration in minutes'],
      min: [1, 'Duration must be at least 1 minute'],
      default: 60,
    },
    startTime: {
      type: Date,
      default: Date.now,
      index: true,
    },
    endTime: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'RUNNING', 'EVALUATING', 'SETTLED', 'REFUNDED'],
      default: 'PUBLISHED',
      index: true,
    },
    // Task-specific content
    quizData: [
      {
        questionText: { type: String },
        options: [{ type: String }],
        correctOptionIndex: { type: Number },
        points: { type: Number, default: 10 },
      },
    ],
    // Coding: Problem description and starter boilerplate
    codingData: {
      problemStatement: { type: String, default: '' },
      constraints: { type: String, default: '' },
      sampleInput: { type: String, default: '' },
      sampleOutput: { type: String, default: '' },
      starterCode: { type: String, default: '' },
    },
    templateData: {
      brief: { type: String, default: '' },
      deliverables: [{ type: String }],
      templateZipUrl: { type: String, default: '' },
      submissionInstructions: { type: String, default: '' },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Super Admin Delegated Access: Host Admins assigned to manage this contest
    assignedAdmins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    payoutDetails: {
      payoutId: { type: String },
      amount: { type: Number },
      payoutMethod: { type: String },
      destination: { type: String },
      utr: { type: String },
      transferredAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for checking if minimum participant threshold is met
contestSchema.virtual('isThresholdMet').get(function () {
  return this.currentEntries >= this.minEntries;
});

module.exports = mongoose.model('Contest', contestSchema);
