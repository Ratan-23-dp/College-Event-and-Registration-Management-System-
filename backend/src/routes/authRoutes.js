const express = require('express');
const {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  logout,
  createStaffUser,
  listUsers,
  updateUser,
  deleteUser,
} = require('../controllers/authController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validateId');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, updateMe);
router.put('/profile', authenticate, updateMe);
router.put('/change-password', authenticate, changePassword);
router.post('/logout', optionalAuth, logout);
router.post('/users', authenticate, authorizeRoles('admin'), createStaffUser);
router.get('/users', authenticate, authorizeRoles('admin'), listUsers);
router.put('/users/:id', authenticate, authorizeRoles('admin'), validateObjectId('id'), updateUser);
router.delete('/users/:id', authenticate, authorizeRoles('admin'), validateObjectId('id'), deleteUser);

module.exports = router;
