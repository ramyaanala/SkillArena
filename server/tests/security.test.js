const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const seedDefaultUsers = require('../utils/seedUsers');
const { shouldSeedDefaultUsers } = seedDefaultUsers;
const User = require('../models/User');
const {
  MIN_SESSION_SECRET_LENGTH,
  getSessionSecret,
  getSessionCookieOptions,
} = require('../config/security');

describe('default user seeding guard (item 1)', () => {
  it('allows seeding outside production by default', () => {
    assert.equal(shouldSeedDefaultUsers({ NODE_ENV: 'development' }), true);
    assert.equal(shouldSeedDefaultUsers({ NODE_ENV: 'test' }), true);
    assert.equal(shouldSeedDefaultUsers({}), true);
  });

  it('blocks seeding in production unless SEED_DEFAULT_USERS=true', () => {
    assert.equal(shouldSeedDefaultUsers({ NODE_ENV: 'production' }), false);
    assert.equal(
      shouldSeedDefaultUsers({ NODE_ENV: 'production', SEED_DEFAULT_USERS: 'false' }),
      false
    );
    assert.equal(
      shouldSeedDefaultUsers({ NODE_ENV: 'production', SEED_DEFAULT_USERS: 'true' }),
      true
    );
  });

  it('skips DB queries and warnings in production without explicit flag', async () => {
    const origFindOne = User.findOne;
    const origWarn = console.warn;
    let dbCalled = false;
    let warnCalled = false;

    User.findOne = async () => {
      dbCalled = true;
      return null;
    };
    console.warn = () => {
      warnCalled = true;
    };

    try {
      const result = await seedDefaultUsers({ NODE_ENV: 'production' });
      assert.deepEqual(result, { skipped: true });
      assert.equal(dbCalled, false);
      assert.equal(warnCalled, false);
    } finally {
      User.findOne = origFindOne;
      console.warn = origWarn;
    }
  });

  it('logs a warning when seeding runs in production with SEED_DEFAULT_USERS=true', async () => {
    const origFindOne = User.findOne;
    const origWarn = console.warn;
    const warnings = [];

    User.findOne = async () => ({ _id: 'existing' });
    console.warn = (msg) => warnings.push(String(msg));

    try {
      const result = await seedDefaultUsers({
        NODE_ENV: 'production',
        SEED_DEFAULT_USERS: 'true',
      });
      assert.equal(result.skipped, false);
      assert.ok(warnings.some((w) => w.includes('WARNING')));
    } finally {
      User.findOne = origFindOne;
      console.warn = origWarn;
    }
  });
});

describe('SESSION_SECRET startup validation (item 2)', () => {
  it('throws in production when SESSION_SECRET is missing', () => {
    assert.throws(
      () => getSessionSecret({ NODE_ENV: 'production' }),
      /SESSION_SECRET/
    );
    assert.throws(
      () => getSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: '   ' }),
      /SESSION_SECRET/
    );
  });

  it('throws in production when SESSION_SECRET is shorter than 32 chars', () => {
    assert.throws(
      () =>
        getSessionSecret({
          NODE_ENV: 'production',
          SESSION_SECRET: 'a'.repeat(MIN_SESSION_SECRET_LENGTH - 1),
        }),
      /32 characters/
    );
  });

  it('accepts SESSION_SECRET of 32+ chars in production', () => {
    const valid = 'x'.repeat(MIN_SESSION_SECRET_LENGTH);
    assert.equal(
      getSessionSecret({ NODE_ENV: 'production', SESSION_SECRET: valid }),
      valid
    );
  });

  it('generates an ephemeral random secret in non-production when missing', () => {
    const origWarn = console.warn;
    console.warn = () => {};
    try {
      const s1 = getSessionSecret({ NODE_ENV: 'development' });
      const s2 = getSessionSecret({ NODE_ENV: 'development' });
      assert.ok(s1.length >= MIN_SESSION_SECRET_LENGTH);
      assert.notEqual(s1, s2);
    } finally {
      console.warn = origWarn;
    }
  });

  it('returns explicit SESSION_SECRET in non-production', () => {
    assert.equal(
      getSessionSecret({ NODE_ENV: 'development', SESSION_SECRET: 'dev-secret' }),
      'dev-secret'
    );
  });
});

describe('session cookie configuration (item 5)', () => {
  it('enforces httpOnly, secure, and sameSite=none in production', () => {
    const cookie = getSessionCookieOptions({ NODE_ENV: 'production' });
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.secure, true);
    assert.equal(cookie.sameSite, 'none');
  });

  it('uses httpOnly, secure=false, and sameSite=lax in development', () => {
    const cookie = getSessionCookieOptions({ NODE_ENV: 'development' });
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.secure, false);
    assert.equal(cookie.sameSite, 'lax');
  });
});
