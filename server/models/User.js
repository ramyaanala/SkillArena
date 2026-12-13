const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId; // Password not required if authenticated via Google
      },
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['customer', 'admin', 'super_admin'],
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Super Admin Granular Access Control (Zero Default Trust: Everything false by default)
    adminPermissions: {
      canManageContests: { type: Boolean, default: false },
      canCreateContests: { type: Boolean, default: false },
      canViewStudents: { type: Boolean, default: false },
      canManageWallets: { type: Boolean, default: false },
      canViewTransactions: { type: Boolean, default: false },
      canDeclareWinners: { type: Boolean, default: false },
    },
    // Single concurrent session tracking
    activeSessionId: {
      type: String,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    lastLoginIp: {
      type: String,
      default: '',
    },
    lastLoginDevice: {
      type: String,
      default: '',
    },
    wallet: {
      balance: {
        type: Number,
        default: 100, // Starter bonus of 100 for customers
        min: [0, 'Balance cannot be negative'],
      },
      winningBalance: {
        type: Number,
        default: 0,
        min: [0, 'Winning balance cannot be negative'],
      },
    },
    stats: {
      contestsEntered: {
        type: Number,
        default: 0,
      },
      contestsWon: {
        type: Number,
        default: 0,
      },
      totalEarnings: {
        type: Number,
        default: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
