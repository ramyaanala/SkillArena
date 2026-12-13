const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');

const { validate, validateObjectId, schemas } = require('../middleware/validateMiddleware');
const { AppError, errorHandler, notFoundHandler } = require('../middleware/errorMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

const VALID_ID = '507f1f77bcf86cd799439011';
const VALID_ID_2 = '507f1f77bcf86cd799439012';

const runMiddleware = (mw, reqOverrides = {}) =>
  new Promise((resolve) => {
    const req = {
      body: {},
      params: {},
      query: {},
      headers: {},
      method: 'POST',
      originalUrl: '/test',
      ...reqOverrides,
    };
    let statusCode = 200;
    let jsonBody = undefined;
    let nextCalled = false;
    let nextErr = undefined;

    const res = {
      status(code) {
        statusCode = code;
        return res;
      },
      json(body) {
        jsonBody = body;
        resolve({ req, statusCode, jsonBody, nextCalled, nextErr });
        return res;
      },
    };

    const next = (err) => {
      nextCalled = true;
      nextErr = err;
      resolve({ req, statusCode, jsonBody, nextCalled, nextErr });
    };

    mw(req, res, next);
  });

describe('validateObjectId middleware', () => {
  it('allows valid 24-hex ObjectId', async () => {
    const res = await runMiddleware(validateObjectId('id'), { params: { id: VALID_ID } });
    assert.equal(res.nextCalled, true);
    assert.equal(res.jsonBody, undefined);
  });

  it('rejects malformed ObjectId with 400 { error, details }', async () => {
    for (const badId of ['not-an-id', '12345', '507f1f77bcf86cd79943901z', '']) {
      const res = await runMiddleware(validateObjectId('id'), { params: { id: badId } });
      assert.equal(res.nextCalled, false);
      assert.equal(res.statusCode, 400);
      assert.equal(typeof res.jsonBody.error, 'string');
      assert.ok(Array.isArray(res.jsonBody.details));
      assert.equal(res.jsonBody.details[0].field, 'id');
    }
  });

  it('supports custom param name (:contestId)', async () => {
    const res = await runMiddleware(validateObjectId('contestId'), { params: { contestId: 'bad' } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonBody.details[0].field, 'contestId');
  });
});

describe('auth validation schemas', () => {
  it('sendOtp accepts valid email (trimmed & lowercased) and rejects invalid/operator payloads', async () => {
    const ok = await runMiddleware(validate({ body: schemas.auth.sendOtp }), {
      body: { email: '  Student@Example.COM  ', name: ' Alex ' },
    });
    assert.equal(ok.nextCalled, true);
    assert.equal(ok.req.body.email, 'student@example.com');
    assert.equal(ok.req.body.name, 'Alex');

    const badEmail = await runMiddleware(validate({ body: schemas.auth.sendOtp }), {
      body: { email: 'invalid-email' },
    });
    assert.equal(badEmail.statusCode, 400);
    assert.ok(Array.isArray(badEmail.jsonBody.details));

    const nosqlInjection = await runMiddleware(validate({ body: schemas.auth.sendOtp }), {
      body: { email: { $ne: '' } },
    });
    assert.equal(nosqlInjection.statusCode, 400);
  });

  it('verifyOtpRegister validates 6-digit OTP, password length, and name length', async () => {
    const ok = await runMiddleware(validate({ body: schemas.auth.verifyOtpRegister }), {
      body: { name: 'Alex', email: 'alex@example.com', otp: 123456, password: 'password123' },
    });
    assert.equal(ok.nextCalled, true);
    assert.equal(ok.req.body.otp, '123456');

    const badOtp = await runMiddleware(validate({ body: schemas.auth.verifyOtpRegister }), {
      body: { name: 'Alex', email: 'alex@example.com', otp: '12ab', password: 'password123' },
    });
    assert.equal(badOtp.statusCode, 400);

    const shortPw = await runMiddleware(validate({ body: schemas.auth.verifyOtpRegister }), {
      body: { name: 'Alex', email: 'alex@example.com', otp: '123456', password: '123' },
    });
    assert.equal(shortPw.statusCode, 400);

    const longName = await runMiddleware(validate({ body: schemas.auth.verifyOtpRegister }), {
      body: { name: 'a'.repeat(51), email: 'alex@example.com', otp: '123456', password: 'password123' },
    });
    assert.equal(longName.statusCode, 400);
  });

  it('login requires string email and password (blocks NoSQL operators)', async () => {
    const ok = await runMiddleware(validate({ body: schemas.auth.login }), {
      body: { email: 'user@example.com', password: 'secret' },
    });
    assert.equal(ok.nextCalled, true);

    const op = await runMiddleware(validate({ body: schemas.auth.login }), {
      body: { email: { $gt: '' }, password: { $gt: '' } },
    });
    assert.equal(op.statusCode, 400);
    assert.equal(op.jsonBody.error, 'Validation failed');
  });

  it('googleAuth requires credential, token, or googleData', async () => {
    const missing = await runMiddleware(validate({ body: schemas.auth.googleAuth }), { body: {} });
    assert.equal(missing.statusCode, 400);

    const ok = await runMiddleware(validate({ body: schemas.auth.googleAuth }), {
      body: { token: 'ya29.sample' },
    });
    assert.equal(ok.nextCalled, true);

    const badGoogleData = await runMiddleware(validate({ body: schemas.auth.googleAuth }), {
      body: { googleData: { googleId: '123', email: 'bad' } },
    });
    assert.equal(badGoogleData.statusCode, 400);
  });
});

describe('contest validation schemas', () => {
  it('create accepts valid contest payload and enforces numeric/date/enum rules', async () => {
    const ok = await runMiddleware(validate({ body: schemas.contest.create }), {
      body: {
        title: 'Algorithm Sprint',
        description: 'Solve 3 coding problems',
        taskType: 'CODING',
        entryFee: 50,
        prizePool: 500,
        minEntries: 5,
        maxEntries: 50,
        durationMinutes: 60,
        startTime: '2026-12-20T10:00:00.000Z',
        endTime: '2026-12-20T11:00:00.000Z',
      },
    });
    assert.equal(ok.nextCalled, true);

    const badRange = await runMiddleware(validate({ body: schemas.contest.create }), {
      body: {
        title: 'Bad Contest',
        description: 'desc',
        taskType: 'QUIZ',
        minEntries: 20,
        maxEntries: 5,
      },
    });
    assert.equal(badRange.statusCode, 400);

    const negativeFee = await runMiddleware(validate({ body: schemas.contest.create }), {
      body: {
        title: 'Neg Fee',
        description: 'desc',
        taskType: 'QUIZ',
        entryFee: -10,
      },
    });
    assert.equal(negativeFee.statusCode, 400);

    const badDates = await runMiddleware(validate({ body: schemas.contest.create }), {
      body: {
        title: 'Bad Dates',
        description: 'desc',
        taskType: 'QUIZ',
        startTime: '2026-12-20T12:00:00.000Z',
        endTime: '2026-12-20T10:00:00.000Z',
      },
    });
    assert.equal(badDates.statusCode, 400);

    const badType = await runMiddleware(validate({ body: schemas.contest.create }), {
      body: { title: 'X', description: 'Y', taskType: 'INVALID' },
    });
    assert.equal(badType.statusCode, 400);
  });

  it('update validates partial fields and blocks invalid ObjectIds in assignedAdmins', async () => {
    const ok = await runMiddleware(validate({ body: schemas.contest.update }), {
      body: { title: 'Updated Title', assignedAdmins: [VALID_ID] },
    });
    assert.equal(ok.nextCalled, true);

    const bad = await runMiddleware(validate({ body: schemas.contest.update }), {
      body: { assignedAdmins: ['invalid-id'] },
    });
    assert.equal(bad.statusCode, 400);
  });

  it('declareWinner validates winnerId, UPI format, and bank/IFSC pairing', async () => {
    const ok = await runMiddleware(validate({ body: schemas.contest.declareWinner }), {
      body: { winnerId: VALID_ID, upiId: 'winner@upi' },
    });
    assert.equal(ok.nextCalled, true);

    const badWinner = await runMiddleware(validate({ body: schemas.contest.declareWinner }), {
      body: { winnerId: 'bad-id' },
    });
    assert.equal(badWinner.statusCode, 400);

    const badUpi = await runMiddleware(validate({ body: schemas.contest.declareWinner }), {
      body: { upiId: 'not-a-upi' },
    });
    assert.equal(badUpi.statusCode, 400);

    const unpairedBank = await runMiddleware(validate({ body: schemas.contest.declareWinner }), {
      body: { bankAccountNumber: '1234567890' },
    });
    assert.equal(unpairedBank.statusCode, 400);
  });

  it('assignAdmin rejects invalid ObjectIds', async () => {
    const ok = await runMiddleware(validate({ body: schemas.contest.assignAdmin }), {
      body: { adminIds: [VALID_ID, VALID_ID_2] },
    });
    assert.equal(ok.nextCalled, true);

    const bad = await runMiddleware(validate({ body: schemas.contest.assignAdmin }), {
      body: { adminId: 'not-valid' },
    });
    assert.equal(bad.statusCode, 400);
  });

  it('submit blocks unsafe URL schemes and negative timeTakenSeconds', async () => {
    const ok = await runMiddleware(validate({ body: schemas.contest.submit }), {
      body: {
        answers: [0, 2, null],
        repoUrl: 'https://github.com/user/repo',
        timeTakenSeconds: 45,
      },
    });
    assert.equal(ok.nextCalled, true);

    const badUrl = await runMiddleware(validate({ body: schemas.contest.submit }), {
      body: { repoUrl: 'javascript:alert(1)' },
    });
    assert.equal(badUrl.statusCode, 400);

    const negTime = await runMiddleware(validate({ body: schemas.contest.submit }), {
      body: { timeTakenSeconds: -5 },
    });
    assert.equal(negTime.statusCode, 400);
  });
});

describe('payment validation schemas', () => {
  it('createOrder & payWithWallet require valid contestId ObjectId', async () => {
    const ok1 = await runMiddleware(validate({ body: schemas.payment.createOrder }), {
      body: { contestId: VALID_ID },
    });
    assert.equal(ok1.nextCalled, true);

    const bad1 = await runMiddleware(validate({ body: schemas.payment.createOrder }), {
      body: { contestId: 'abc' },
    });
    assert.equal(bad1.statusCode, 400);

    const bad2 = await runMiddleware(validate({ body: schemas.payment.payWithWallet }), {
      body: {},
    });
    assert.equal(bad2.statusCode, 400);
  });

  it('verifyPayment requires orderId, paymentId, signature, and valid contestId', async () => {
    const ok = await runMiddleware(validate({ body: schemas.payment.verifyPayment }), {
      body: {
        razorpay_order_id: 'order_123',
        razorpay_payment_id: 'pay_123',
        razorpay_signature: 'sig_abc',
        contestId: VALID_ID,
      },
    });
    assert.equal(ok.nextCalled, true);

    const missingSig = await runMiddleware(validate({ body: schemas.payment.verifyPayment }), {
      body: {
        razorpay_order_id: 'order_123',
        razorpay_payment_id: 'pay_123',
        contestId: VALID_ID,
      },
    });
    assert.equal(missingSig.statusCode, 400);
  });

  it('refundEnrollment requires enrollmentId OR (contestId + userId) as valid ObjectIds', async () => {
    const okEnrollment = await runMiddleware(validate({ body: schemas.payment.refundEnrollment }), {
      body: { enrollmentId: VALID_ID },
    });
    assert.equal(okEnrollment.nextCalled, true);

    const okPair = await runMiddleware(validate({ body: schemas.payment.refundEnrollment }), {
      body: { contestId: VALID_ID, userId: VALID_ID_2 },
    });
    assert.equal(okPair.nextCalled, true);

    const missing = await runMiddleware(validate({ body: schemas.payment.refundEnrollment }), {
      body: { contestId: VALID_ID },
    });
    assert.equal(missing.statusCode, 400);
  });

  it('withdrawWinnings requires positive amount and UPI or Bank+IFSC', async () => {
    const okUpi = await runMiddleware(validate({ body: schemas.payment.withdrawWinnings }), {
      body: { amount: 250, upiId: 'student@okaxis' },
    });
    assert.equal(okUpi.nextCalled, true);

    const zeroAmt = await runMiddleware(validate({ body: schemas.payment.withdrawWinnings }), {
      body: { amount: 0, upiId: 'student@okaxis' },
    });
    assert.equal(zeroAmt.statusCode, 400);

    const missingDest = await runMiddleware(validate({ body: schemas.payment.withdrawWinnings }), {
      body: { amount: 100 },
    });
    assert.equal(missingDest.statusCode, 400);
  });
});

describe('customer & superAdmin validation schemas', () => {
  it('adjustWallet validates positive amount and allowed types', async () => {
    const ok = await runMiddleware(validate({ body: schemas.customer.adjustWallet }), {
      body: { amount: 100, type: 'credit', walletType: 'balance' },
    });
    assert.equal(ok.nextCalled, true);

    const badType = await runMiddleware(validate({ body: schemas.customer.adjustWallet }), {
      body: { amount: 100, type: 'hack' },
    });
    assert.equal(badType.statusCode, 400);

    const badAmt = await runMiddleware(validate({ body: schemas.customer.adjustWallet }), {
      body: { amount: -50, type: 'debit' },
    });
    assert.equal(badAmt.statusCode, 400);
  });

  it('createAdmin & updateAdminPermissions validate emails, passwords, booleans, and ObjectIds', async () => {
    const ok = await runMiddleware(validate({ body: schemas.superAdmin.createAdmin }), {
      body: {
        name: 'Host Admin',
        email: 'host@example.com',
        password: 'password123',
        adminPermissions: { canCreateContests: true },
        assignedContests: [VALID_ID],
      },
    });
    assert.equal(ok.nextCalled, true);

    const badAssign = await runMiddleware(validate({ body: schemas.superAdmin.updateAdminPermissions }), {
      body: { assignedContests: ['bad-id'] },
    });
    assert.equal(badAssign.statusCode, 400);
  });
});

describe('central errorHandler & notFoundHandler', () => {
  const invokeError = (err) => {
    let statusCode = 200;
    let body;
    const res = {
      status(code) {
        statusCode = code;
        return res;
      },
      json(payload) {
        body = payload;
        return res;
      },
    };
    errorHandler(err, {}, res, () => {});
    return { statusCode, body };
  };

  it('maps AppError to its statusCode with { error, details }', () => {
    const out = invokeError(new AppError(409, 'Already exists', [{ field: 'email', message: 'Taken' }]));
    assert.equal(out.statusCode, 409);
    assert.equal(out.body.error, 'Already exists');
    assert.equal(out.body.details[0].field, 'email');
  });

  it('maps Mongoose CastError to 400', () => {
    const err = new Error('Cast failed');
    err.name = 'CastError';
    err.path = '_id';
    const out = invokeError(err);
    assert.equal(out.statusCode, 400);
    assert.equal(out.body.error, 'Invalid resource identifier');
  });

  it('maps Mongoose ValidationError to 400', () => {
    const err = new Error('Validation failed');
    err.name = 'ValidationError';
    err.errors = { title: { message: 'Title is required' } };
    const out = invokeError(err);
    assert.equal(out.statusCode, 400);
    assert.equal(out.body.details[0].field, 'title');
  });

  it('maps Mongo duplicate key (11000) to 409', () => {
    const err = new Error('Duplicate key');
    err.code = 11000;
    err.keyValue = { email: 'dup@example.com' };
    const out = invokeError(err);
    assert.equal(out.statusCode, 409);
    assert.equal(out.body.details[0].field, 'email');
  });

  it('maps offline Mongo errors to 503', () => {
    const err = new Error('Operation buffering timed out after 10000ms');
    err.name = 'MongooseError';
    const out = invokeError(err);
    assert.equal(out.statusCode, 503);
  });

  it('hides internal message and stack trace in production', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const secretErr = new Error('Sensitive SQL/DB crash detail');
      const out = invokeError(secretErr);
      assert.equal(out.statusCode, 500);
      assert.equal(out.body.error, 'Internal Server Error');
      assert.equal(out.body.stack, undefined);
      assert.equal(out.body.details, null);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it('notFoundHandler returns 404 { error, details }', async () => {
    const res = await runMiddleware(notFoundHandler, { method: 'GET', originalUrl: '/api/missing' });
    assert.equal(res.statusCode, 404);
    assert.equal(res.jsonBody.error, 'Route not found');
    assert.ok(Array.isArray(res.jsonBody.details));
  });
});

describe('rate limit middleware', () => {
  it('returns 429 { error, details } after exceeding threshold', async () => {
    const app = express();
    const limiter = createRateLimiter({
      windowMs: 60 * 1000,
      max: 2,
      message: 'Rate limit hit',
    });
    app.post('/limited', limiter, (_req, res) => res.json({ ok: true }));

    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    const post = () =>
      new Promise((resolve, reject) => {
        const addr = server.address();
        const req = http.request(
          { hostname: '127.0.0.1', port: addr.port, path: '/limited', method: 'POST' },
          (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
          }
        );
        req.on('error', reject);
        req.end();
      });

    try {
      const r1 = await post();
      const r2 = await post();
      const r3 = await post();
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.equal(r3.body.error, 'Rate limit hit');
      assert.ok(Array.isArray(r3.body.details));
    } finally {
      server.close();
    }
  });
});
