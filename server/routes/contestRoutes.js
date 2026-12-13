const express = require('express');
const router = express.Router();
const {
  createContest,
  updateContest,
  getContests,
  getMyContests,
  getContestById,
  getContestLeaderboard,
  declareWinner,
  startContestTask,
  submitContestTask,
  publishContest,
  assignAdminToContest,
  getAdminDashboardStats,
  deleteContest,
} = require('../controllers/contestController');
const { protect, adminOnly, superAdminOnly } = require('../middleware/authMiddleware');
const { validate, validateObjectId, schemas } = require('../middleware/validateMiddleware');

// Host Admin & Super Admin Metrics
router.get('/admin/stats', protect, adminOnly, getAdminDashboardStats);

// Student Personal Activity & Contests List
router.get('/my-contests', protect, getMyContests);
router.get('/', validate({ query: schemas.contest.listQuery }), getContests);
router.get('/:id', validateObjectId('id'), getContestById);
router.get('/:id/leaderboard', validateObjectId('id'), getContestLeaderboard);

// Student Task Actions
router.post('/:id/start', protect, validateObjectId('id'), startContestTask);
router.post('/:id/submit', protect, validateObjectId('id'), validate({ body: schemas.contest.submit }), submitContestTask);

// Staff (Admin & Super Admin) Routes
router.post('/', protect, adminOnly, validate({ body: schemas.contest.create }), createContest);
router.put('/:id', protect, adminOnly, validateObjectId('id'), validate({ body: schemas.contest.update }), updateContest);
router.patch('/:id/publish', protect, adminOnly, validateObjectId('id'), publishContest);
router.post('/:id/declare-winner', protect, adminOnly, validateObjectId('id'), validate({ body: schemas.contest.declareWinner }), declareWinner);

// Super Admin Strict Routes
router.patch('/:id/assign-admin', protect, superAdminOnly, validateObjectId('id'), validate({ body: schemas.contest.assignAdmin }), assignAdminToContest);
router.delete('/:id', protect, superAdminOnly, validateObjectId('id'), deleteContest);

module.exports = router;
