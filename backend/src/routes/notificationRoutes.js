const express = require('express');
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateId');

const router = express.Router();

router.use(authenticate);
router.get('/', getMyNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validateObjectId('id'), markNotificationRead);

module.exports = router;
