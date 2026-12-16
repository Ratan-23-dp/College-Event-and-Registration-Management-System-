const express = require('express');
const {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  cancelEvent,
} = require('../controllers/eventController');
const { registerForEvent } = require('../controllers/registrationController');
const { getEventRegistrations } = require('../controllers/organizerController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateId');

const router = express.Router();

router.get('/', optionalAuth, listEvents);
router.post('/', authenticate, authorizeRoles('organizer', 'admin'), createEvent);
router.get('/:id', validateObjectId('id'), optionalAuth, getEventById);
router.put('/:id', validateObjectId('id'), authenticate, authorizeRoles('organizer', 'admin'), updateEvent);
router.patch('/:id/cancel', validateObjectId('id'), authenticate, authorizeRoles('organizer', 'admin'), cancelEvent);
router.delete('/:id', validateObjectId('id'), authenticate, authorizeRoles('organizer', 'admin'), cancelEvent);

// Registration & Organizer attendee endpoints nested under /api/events/:id
router.post('/:id/register', validateObjectId('id'), authenticate, authorizeRoles('student'), registerForEvent);
router.get('/:id/registrations', validateObjectId('id'), authenticate, authorizeRoles('organizer', 'admin'), getEventRegistrations);

module.exports = router;
