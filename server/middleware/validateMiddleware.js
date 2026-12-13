const { z } = require('zod');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const OTP_REGEX = /^\d{6}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/i;

const isSafeHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

// Reusable primitives
const objectIdSchema = z
  .string({ message: 'ID must be a string' })
  .trim()
  .regex(OBJECT_ID_REGEX, 'Must be a valid 24-character MongoDB ObjectId');

const optionalObjectIdSchema = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional();

const emailSchema = z
  .string({ message: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address')
  .max(254, 'Email address is too long');

const passwordSchema = z
  .string({ message: 'Password is required' })
  .min(6, 'Password must be at least 6 characters long')
  .max(128, 'Password cannot exceed 128 characters');

const safeUrlSchema = z
  .string()
  .trim()
  .refine(isSafeHttpUrl, 'URL must start with http:// or https://');

const isoDateOrDateString = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Must be a valid date string');

const adminPermissionsSchema = z.object({
  canManageContests: z.boolean().optional(),
  canCreateContests: z.boolean().optional(),
  canViewStudents: z.boolean().optional(),
  canManageWallets: z.boolean().optional(),
  canViewTransactions: z.boolean().optional(),
  canDeclareWinners: z.boolean().optional(),
});

const quizQuestionSchema = z.object({
  questionText: z.string().trim().min(1, 'Question text is required').max(1000).optional(),
  options: z.array(z.string().max(500)).min(2, 'Quiz question must have at least 2 options').optional(),
  correctOptionIndex: z.number().int().min(0).optional(),
  points: z.number().min(0).max(10000).optional(),
});

const codingDataSchema = z.object({
  problemStatement: z.string().max(20000).optional(),
  constraints: z.string().max(10000).optional(),
  sampleInput: z.string().max(10000).optional(),
  sampleOutput: z.string().max(10000).optional(),
  starterCode: z.string().max(50000).optional(),
});

const templateDataSchema = z.object({
  brief: z.string().max(20000).optional(),
  deliverables: z.array(z.string().max(500)).optional(),
  templateZipUrl: z.union([safeUrlSchema, z.literal('')]).optional(),
  submissionInstructions: z.string().max(10000).optional(),
});

const contestBaseBody = z.object({
  title: z.string({ message: 'Title is required' }).trim().min(1, 'Title cannot be empty').max(100, 'Title cannot exceed 100 characters'),
  description: z.string({ message: 'Description is required' }).trim().min(1, 'Description cannot be empty').max(5000, 'Description cannot exceed 5000 characters'),
  taskType: z.enum(['QUIZ', 'CODING', 'TEMPLATE'], {
    message: 'Task format type must be QUIZ, CODING, or TEMPLATE',
  }),
  entryFee: z.coerce.number().finite().min(0, 'Entry fee cannot be negative').max(1000000).default(0),
  prizePool: z.coerce.number().finite().min(0, 'Prize pool cannot be negative').max(10000000).default(0),
  minEntries: z.coerce.number().int().min(1, 'Minimum entries must be at least 1').max(100000).default(5),
  maxEntries: z.coerce.number().int().min(1, 'Maximum entries must be at least 1').max(100000).default(50),
  durationMinutes: z.coerce.number().int().min(1, 'Duration must be at least 1 minute').max(10080, 'Duration cannot exceed 7 days').default(60),
  startTime: z.union([isoDateOrDateString, z.null(), z.undefined()]).optional(),
  endTime: z.union([isoDateOrDateString, z.null(), z.undefined()]).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'RUNNING', 'EVALUATING', 'SETTLED', 'REFUNDED']).optional(),
  quizData: z.array(quizQuestionSchema).optional(),
  codingData: codingDataSchema.optional(),
  templateData: templateDataSchema.optional(),
  assignedAdmin: optionalObjectIdSchema,
  assignedAdmins: z.array(objectIdSchema).optional(),
});

const formatZodIssues = (issues, location) =>
  issues.map((issue) => ({
    location,
    field: Array.isArray(issue.path) ? issue.path.join('.') : '',
    message: issue.message,
  }));

/**
 * Reusable validation middleware for Express routes.
 * Validates params, query, and/or body using Zod schemas and returns 400 { error, details }.
 */
const validate = ({ body, params, query } = {}) => {
  return (req, res, next) => {
    const details = [];

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, 'params'));
      } else {
        req.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, 'query'));
      } else {
        req.query = result.data;
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, 'body'));
      } else {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details,
      });
    }

    return next();
  };
};

/**
 * Reusable MongoDB ObjectId route param guard.
 * Responds with 400 { error, details } when malformed.
 */
const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const value = req.params?.[paramName];
    const result = objectIdSchema.safeParse(value);
    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid ID format',
        details: [
          {
            location: 'params',
            field: paramName,
            message: 'Must be a valid 24-character MongoDB ObjectId',
          },
        ],
      });
    }
    req.params[paramName] = result.data;
    return next();
  };
};

const schemas = {
  auth: {
    sendOtp: z.object({
      email: emailSchema,
      name: z.string().trim().min(1, 'Name cannot be empty').max(50, 'Name cannot exceed 50 characters').optional(),
    }),
    verifyOtpRegister: z.object({
      name: z.string({ message: 'Name is required' }).trim().min(1, 'Name cannot be empty').max(50, 'Name cannot exceed 50 characters'),
      email: emailSchema,
      otp: z.union([z.string(), z.number()])
        .transform((val) => String(val).trim())
        .refine((val) => OTP_REGEX.test(val), 'OTP must be a 6-digit numeric code'),
      password: passwordSchema,
    }),
    login: z.object({
      email: emailSchema,
      password: z.string({ message: 'Password is required' }).min(1, 'Password is required').max(128, 'Password is too long'),
      forceLogoutOthers: z.boolean().optional(),
    }),
    googleAuth: z
      .object({
        credential: z.string().trim().min(1).optional(),
        token: z.string().trim().min(1).optional(),
        password: passwordSchema.optional(),
        forceLogoutOthers: z.boolean().optional(),
        googleData: z
          .object({
            googleId: z.string().trim().min(1, 'Google ID is required'),
            email: emailSchema,
            name: z.string().trim().max(50).optional(),
            avatar: z.string().trim().max(2048).optional(),
          })
          .optional(),
      })
      .refine(
        (data) => Boolean(data.credential || data.token || data.googleData),
        { message: 'Please provide Google credential, access token, or googleData' }
      ),
  },
  contest: {
    create: contestBaseBody.superRefine((data, ctx) => {
      if (data.maxEntries < data.minEntries) {
        ctx.addIssue({
          code: 'custom',
          path: ['maxEntries'],
          message: 'Maximum entries must be greater than or equal to minimum entries',
        });
      }
      if (data.startTime && data.endTime && Date.parse(data.endTime) <= Date.parse(data.startTime)) {
        ctx.addIssue({
          code: 'custom',
          path: ['endTime'],
          message: 'End time must be after start time',
        });
      }
    }),
    update: contestBaseBody.partial().superRefine((data, ctx) => {
      if (data.minEntries !== undefined && data.maxEntries !== undefined && data.maxEntries < data.minEntries) {
        ctx.addIssue({
          code: 'custom',
          path: ['maxEntries'],
          message: 'Maximum entries must be greater than or equal to minimum entries',
        });
      }
      if (data.startTime && data.endTime && Date.parse(data.endTime) <= Date.parse(data.startTime)) {
        ctx.addIssue({
          code: 'custom',
          path: ['endTime'],
          message: 'End time must be after start time',
        });
      }
    }),
    declareWinner: z
      .object({
        winnerId: objectIdSchema.optional(),
        upiId: z.string().trim().regex(UPI_REGEX, 'Invalid UPI ID format').optional(),
        bankAccountNumber: z.string().trim().min(6, 'Bank account number is too short').max(30).optional(),
        ifscCode: z.string().trim().regex(IFSC_REGEX, 'Invalid IFSC code format').optional(),
        accountHolderName: z.string().trim().min(1).max(100).optional(),
      })
      .superRefine((data, ctx) => {
        if ((data.bankAccountNumber && !data.ifscCode) || (!data.bankAccountNumber && data.ifscCode)) {
          ctx.addIssue({
            code: 'custom',
            path: [data.bankAccountNumber ? 'ifscCode' : 'bankAccountNumber'],
            message: 'Both bank account number and IFSC code must be provided together',
          });
        }
      }),
    assignAdmin: z.object({
      adminId: optionalObjectIdSchema,
      adminIds: z.array(objectIdSchema).optional(),
    }),
    submit: z.object({
      answers: z.array(z.union([z.number().int().min(0), z.null()])).optional(),
      solutionCode: z.string().max(100000).optional(),
      language: z.string().trim().max(50).optional(),
      deliverables: z.array(z.string().max(1000)).optional(),
      repoUrl: z.union([safeUrlSchema, z.literal('')]).optional(),
      liveUrl: z.union([safeUrlSchema, z.literal('')]).optional(),
      notes: z.string().max(10000).optional(),
      timeTakenSeconds: z.coerce.number().finite().min(0, 'Time taken cannot be negative').max(604800).optional(),
    }),
    listQuery: z.object({
      taskType: z.enum(['ALL', 'QUIZ', 'CODING', 'TEMPLATE']).optional(),
      status: z.enum(['DRAFT', 'PUBLISHED', 'RUNNING', 'EVALUATING', 'SETTLED', 'REFUNDED']).optional(),
      scope: z.enum(['managed', 'all']).optional(),
      forAdminDashboard: z.enum(['true', 'false']).optional(),
    }),
  },
  payment: {
    createOrder: z.object({
      contestId: objectIdSchema,
    }),
    payWithWallet: z.object({
      contestId: objectIdSchema,
    }),
    verifyPayment: z.object({
      razorpay_order_id: z.string({ message: 'Order ID is required' }).trim().min(1, 'Order ID cannot be empty').max(128),
      razorpay_payment_id: z.string({ message: 'Payment ID is required' }).trim().min(1, 'Payment ID cannot be empty').max(128),
      razorpay_signature: z.string({ message: 'Payment signature is required' }).trim().min(1, 'Payment signature cannot be empty').max(256),
      contestId: objectIdSchema,
    }),
    refundEnrollment: z
      .object({
        enrollmentId: objectIdSchema.optional(),
        contestId: objectIdSchema.optional(),
        userId: objectIdSchema.optional(),
      })
      .refine(
        (data) => Boolean(data.enrollmentId || (data.contestId && data.userId)),
        { message: 'Please provide either enrollmentId or both contestId and userId' }
      ),
    withdrawWinnings: z
      .object({
        amount: z.coerce.number().finite().positive('Withdrawal amount must be greater than 0').max(10000000),
        upiId: z.string().trim().regex(UPI_REGEX, 'Invalid UPI ID format').optional(),
        bankAccountNumber: z.string().trim().min(6, 'Bank account number must be at least 6 characters').max(30).optional(),
        ifscCode: z.string().trim().regex(IFSC_REGEX, 'Invalid IFSC code format').optional(),
        accountHolderName: z.string().trim().min(1).max(100).optional(),
      })
      .refine(
        (data) => Boolean(data.upiId || (data.bankAccountNumber && data.ifscCode)),
        { message: 'Please provide either a UPI ID or Bank Account Number with IFSC code' }
      ),
  },
  customer: {
    adjustWallet: z.object({
      amount: z.coerce.number().finite().positive('Adjustment amount must be greater than 0').max(10000000),
      type: z.enum(['credit', 'debit', 'CREDIT', 'DEBIT']).default('credit'),
      walletType: z.enum(['balance', 'winningBalance']).default('balance'),
      balanceType: z.enum(['DEPOSIT', 'WINNING']).optional(),
      reason: z.string().trim().max(500).optional(),
    }),
  },
  superAdmin: {
    createAdmin: z.object({
      name: z.string({ message: 'Name is required' }).trim().min(1, 'Name cannot be empty').max(50, 'Name cannot exceed 50 characters'),
      email: emailSchema,
      password: passwordSchema,
      adminPermissions: adminPermissionsSchema.optional(),
      assignedContests: z.array(objectIdSchema).optional(),
    }),
    updateAdminPermissions: z.object({
      adminPermissions: adminPermissionsSchema.optional(),
      assignedContests: z.array(objectIdSchema).optional(),
    }),
  },
};

module.exports = {
  validate,
  validateObjectId,
  objectIdSchema,
  schemas,
};
