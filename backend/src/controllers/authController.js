const bcrypt = require('bcryptjs');
const { User, USER_ROLES } = require('../models/User');
const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { Notification } = require('../models/Notification');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { AppError } = require('../utils/AppError');
const {
  requiredText,
  normalizeEmail,
  validatePassword,
  validateStudentFields,
} = require('../utils/authValidation');

const SALT_ROUNDS = 10;

function getRequestBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new AppError('Request body must be a JSON object', 400, 'VALIDATION_ERROR');
  }
  return req.body;
}

async function buildUserStats(user) {
  if (user.role !== 'student') {
    return null;
  }

  const now = new Date();
  const registrations = await Registration.find({
    student: user._id,
    status: 'registered',
  }).populate('event');

  let activeUpcoming = 0;
  let completedEvents = 0;
  let learningHours = 0;
  let certificates = 0;

  for (const reg of registrations) {
    if (!reg.event) continue;
    const isCompleted = reg.event.status !== 'cancelled' && new Date(reg.event.date) < now;
    if (isCompleted) {
      completedEvents += 1;
      learningHours += Number(reg.event.learningHours || 0);
      if (reg.certificateIssued) certificates += 1;
    } else if (reg.event.status === 'active') {
      activeUpcoming += 1;
    }
  }

  return {
    registeredEvents: activeUpcoming,
    completedEvents,
    learningHours,
    certificates,
    totalActiveRegistrations: registrations.length,
  };
}

async function register(req, res, next) {
  try {
    const body = getRequestBody(req);
    if (body.role !== undefined && body.role !== 'student') {
      throw new AppError(
        'Public registration is only available for student accounts',
        403,
        'ROLE_NOT_ALLOWED'
      );
    }

    const name = requiredText(body.name, 'Full name', 100);
    const email = normalizeEmail(body.email);
    const password = body.password;
    validatePassword(password);

    if (typeof body.confirmPassword !== 'string' || password !== body.confirmPassword) {
      throw new AppError('Password and confirm password must match', 400, 'PASSWORD_MISMATCH');
    }

    const studentFields = validateStudentFields(body);
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const user = await User.create({
      name,
      username: email.split('@')[0].slice(0, 50),
      email,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
      role: 'student',
      ...studentFields,
      studentId: studentFields.rollNumber,
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to College Event System',
      message: 'Your student account is ready. Browse upcoming campus events and register for seats.',
      type: 'system',
    });

    return res.status(201).json({
      message: 'Student registered successfully',
      user,
      stats: await buildUserStats(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const body = getRequestBody(req);
    const email = normalizeEmail(body.email);
    const password = body.password;
    if (typeof password !== 'string' || !password) {
      throw new AppError('Password is required', 400, 'VALIDATION_ERROR');
    }

    const user = await User.findOne({ email }).select('+passwordHash +tokenVersion');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }
    if (!user.isActive) {
      throw new AppError('This account is inactive. Contact an administrator.', 403, 'ACCOUNT_INACTIVE');
    }
    if (body.loginRole !== undefined && !USER_ROLES.includes(body.loginRole)) {
      throw new AppError('Choose a valid account type', 400, 'INVALID_ROLE');
    }
    if (body.loginRole && body.loginRole !== user.role) {
      throw new AppError(`This account uses the ${user.role} login option`, 403, 'ROLE_MISMATCH');
    }

    const stats = await buildUserStats(user);
    setAuthCookie(res, signToken(user));
    return res.status(200).json({
      message: 'Login successful',
      user,
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    return res.status(200).json({
      user: req.user,
      stats: await buildUserStats(req.user),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const body = getRequestBody(req);
    if (body.role !== undefined || body.isActive !== undefined) {
      throw new AppError('You cannot change your role or account status', 403, 'PROFILE_FIELD_FORBIDDEN');
    }

    const fields = ['name', 'username', 'collegeName', 'department', 'course', 'semester', 'rollNumber'];
    for (const field of fields) {
      if (body[field] === undefined) continue;
      if (field === 'semester') {
        const semester = Number(body.semester);
        if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
          throw new AppError('Semester must be a whole number from 1 to 12', 400, 'VALIDATION_ERROR');
        }
        req.user.semester = semester;
      } else if (field === 'username' && body.username === '') {
        req.user.username = '';
      } else {
        req.user[field] = requiredText(body[field], field, field === 'name' ? 100 : 150);
      }
    }
    if (body.studentId !== undefined) {
      req.user.studentId = requiredText(body.studentId, 'Roll number', 50);
      req.user.rollNumber = req.user.studentId;
    }

    await req.user.save();
    return res.status(200).json({
      message: 'Profile updated successfully',
      user: req.user,
      stats: await buildUserStats(req.user),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = getRequestBody(req);
    if (typeof currentPassword !== 'string' || !currentPassword) {
      throw new AppError('Current password is required', 400, 'VALIDATION_ERROR');
    }
    validatePassword(newPassword);
    if (newPassword !== confirmPassword) {
      throw new AppError('New password and confirm password must match', 400, 'PASSWORD_MISMATCH');
    }
    if (currentPassword === newPassword) {
      throw new AppError('New password must be different from the current password', 400, 'PASSWORD_UNCHANGED');
    }

    const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');
    if (!user) {
      throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError('Current password is incorrect', 401, 'INVALID_CURRENT_PASSWORD');
    }

    user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    user.tokenVersion += 1;
    await user.save();

    setAuthCookie(res, signToken(user));
    return res.status(200).json({
      message: 'Password changed successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    if (req.user) {
      req.user.tokenVersion += 1;
      await req.user.save();
    }
    clearAuthCookie(res);
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    clearAuthCookie(res);
    return next(err);
  }
}

async function createStaffUser(req, res, next) {
  try {
    const body = getRequestBody(req);
    const name = requiredText(body.name, 'Name', 100);
    const email = normalizeEmail(body.email);
    const password = body.password;
    validatePassword(password);

    if (!['student', 'organizer'].includes(body.role)) {
      throw new AppError('Admin accounts can only be created with the setup command', 400, 'INVALID_ROLE');
    }

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const userFields = body.role === 'student'
      ? validateStudentFields(body)
      : { department: body.department ? requiredText(body.department, 'Department') : 'Administration' };

    const user = await User.create({
      name,
      username: email.split('@')[0].slice(0, 50),
      email,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
      role: body.role,
      ...userFields,
      ...(body.role === 'student' ? { studentId: userFields.rollNumber } : {}),
    });

    return res.status(201).json({
      message: `${body.role} account created successfully`,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const filter = {};
    if (req.query.role && ['student', 'organizer', 'admin'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ users });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const body = getRequestBody(req);
    const user = await User.findById(req.params.id).select('+tokenVersion');
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const wasActiveAdmin = user.role === 'admin' && user.isActive;
    if (body.role !== undefined) {
      if (!['student', 'organizer'].includes(body.role)) {
        throw new AppError('Role must be student or organizer', 400, 'INVALID_ROLE');
      }
      if (body.role === 'student' && user.role !== 'student') {
        const studentFields = validateStudentFields(body);
        Object.assign(user, studentFields, { studentId: studentFields.rollNumber });
      }
      user.role = body.role;
    }
    if (body.name !== undefined) user.name = requiredText(body.name, 'Name', 100);
    if (body.email !== undefined) user.email = normalizeEmail(body.email);
    if (body.department !== undefined) {
      user.department = requiredText(body.department, 'Department');
    }
    if (body.collegeName !== undefined) {
      user.collegeName = requiredText(body.collegeName, 'College name');
    }
    if (body.course !== undefined) user.course = requiredText(body.course, 'Course', 100);
    if (body.semester !== undefined) {
      const semester = Number(body.semester);
      if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
        throw new AppError('Semester must be a whole number from 1 to 12', 400, 'VALIDATION_ERROR');
      }
      user.semester = semester;
    }
    if (body.rollNumber !== undefined) {
      user.rollNumber = requiredText(body.rollNumber, 'Roll number', 50);
      user.studentId = user.rollNumber;
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        throw new AppError('isActive must be true or false', 400, 'VALIDATION_ERROR');
      }
      user.isActive = body.isActive;
    }

    const roleChanged = user.isModified('role');
    const statusChanged = user.isModified('isActive');
    if (wasActiveAdmin && (roleChanged || statusChanged)) {
      const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdmins <= 1 && (user.role !== 'admin' || !user.isActive)) {
        throw new AppError('The last active admin account cannot be disabled or changed', 400, 'LAST_ADMIN');
      }
    }
    if (roleChanged || statusChanged) user.tokenVersion += 1;
    await user.save();

    return res.status(200).json({ message: 'User updated successfully', user });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    if (user._id.equals(req.user._id)) {
      throw new AppError('You cannot delete your own account', 400, 'CANNOT_DELETE_SELF');
    }
    if (user.role === 'admin' && user.isActive) {
      const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdmins <= 1) {
        throw new AppError('The last active admin account cannot be deleted', 400, 'LAST_ADMIN');
      }
    }

    await Event.updateMany(
      { createdBy: user._id },
      { $set: { createdBy: req.user._id, organizerName: req.user.name } }
    );
    await Promise.all([
      Registration.deleteMany({ student: user._id }),
      Notification.deleteMany({ user: user._id }),
      Event.updateMany(
        { authorizedOrganizers: user._id },
        { $pull: { authorizedOrganizers: user._id } }
      ),
    ]);
    await User.findByIdAndDelete(user._id);

    return res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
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
  buildUserStats,
};
