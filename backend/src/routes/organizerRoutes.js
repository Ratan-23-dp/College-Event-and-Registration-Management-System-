const express = require('express');
const { getOrganizerDashboard } = require('../controllers/organizerController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', authenticate, authorizeRoles('organizer', 'admin'), getOrganizerDashboard);

module.exports = router;
