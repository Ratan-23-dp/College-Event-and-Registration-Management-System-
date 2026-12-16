const express = require('express');
const { getAllRegistrations } = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/registrations', authenticate, authorizeRoles('admin'), getAllRegistrations);

module.exports = router;
