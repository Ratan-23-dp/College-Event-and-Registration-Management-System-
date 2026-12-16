const express = require('express');
const {
  getMyRegistrations,
  cancelRegistration,
} = require('../controllers/registrationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateId');

const router = express.Router();

router.get('/my', authenticate, authorizeRoles('student'), getMyRegistrations);
router.delete('/:id', validateObjectId('id'), authenticate, cancelRegistration);

module.exports = router;
