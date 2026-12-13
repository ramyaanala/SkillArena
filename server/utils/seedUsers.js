const User = require('../models/User');

/**
 * Default users should only be seeded outside production,
 * or when SEED_DEFAULT_USERS=true is explicitly set.
 */
const shouldSeedDefaultUsers = (env = process.env) => {
  return env.NODE_ENV !== 'production' || env.SEED_DEFAULT_USERS === 'true';
};

const seedDefaultUsers = async (env = process.env) => {
  if (!shouldSeedDefaultUsers(env)) {
    return { skipped: true };
  }

  console.warn(
    '⚠️  [SECURITY WARNING] Seeding default accounts with development passwords (disable in production).'
  );

  try {
    // 1. Seed Super Admin
    const superAdminExists = await User.findOne({ email: 'superadmin@contest.com' });
    if (!superAdminExists) {
      await User.create({
        name: 'Chief Super Administrator',
        email: 'superadmin@contest.com',
        password: 'password123',
        role: 'super_admin',
        wallet: { balance: 0, winningBalance: 0 },
      });
      console.log('🌱 Seeded default Super Admin user: superadmin@contest.com');
    }

    // 2. Seed Admin
    const adminExists = await User.findOne({ email: 'admin@contest.com' });
    if (!adminExists) {
      await User.create({
        name: 'Portal Administrator',
        email: 'admin@contest.com',
        password: 'password123',
        role: 'admin',
        wallet: { balance: 0, winningBalance: 0 },
      });
      console.log('🌱 Seeded default Admin user: admin@contest.com');
    }

    // 3. Seed Student
    const studentExists = await User.findOne({ email: 'student@contest.com' });
    if (!studentExists) {
      await User.create({
        name: 'Alex Student',
        email: 'student@contest.com',
        password: 'password123',
        role: 'customer',
        wallet: { balance: 250, winningBalance: 50 },
        stats: { contestsEntered: 4, contestsWon: 1, totalEarnings: 50 },
      });
      console.log('🌱 Seeded default Student user: student@contest.com');
    }

    return { skipped: false };
  } catch (error) {
    console.error('Error seeding default users:', error.message);
    return { skipped: false, error: error.message };
  }
};

seedDefaultUsers.shouldSeedDefaultUsers = shouldSeedDefaultUsers;

module.exports = seedDefaultUsers;
