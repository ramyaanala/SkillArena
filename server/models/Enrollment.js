const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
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
    paymentId: {
      type: String,
      default: null,
    },
    orderId: {
      type: String,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['WALLET', 'RAZORPAY', 'FREE'],
      default: 'WALLET',
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: [0, 'Amount cannot be negative'],
    },
    status: {
      type: String,
      enum: ['ENROLLED', 'REFUNDED', 'CANCELLED'],
      default: 'ENROLLED',
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate enrollment for the same contest by the same user
enrollmentSchema.index({ contest: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
