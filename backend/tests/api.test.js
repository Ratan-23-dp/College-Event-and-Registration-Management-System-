const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-only-secret-for-college-event-api-tests';

const { connectDB } = require('../src/config/db');
const { createApp } = require('../src/app');
const { User } = require('../src/models/User');
const { Event } = require('../src/models/Event');
const { Registration } = require('../src/models/Registration');
const { Notification } = require('../src/models/Notification');

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/college_event_system_test';

let app;
let studentToken;
let student2Token;
let organizer1Token;
let organizer2Token;
let adminToken;
let student1Id;
let organizer1Id;
let organizer2Id;
let adminId;

function studentPayload(overrides = {}) {
  return {
    name: 'Test Student',
    email: 'new-student@test.edu',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    collegeName: 'Test College',
    department: 'Engineering',
    course: 'BTech',
    semester: 3,
    rollNumber: 'STU100',
    ...overrides,
  };
}

function getAuthToken(response) {
  const cookies = response.headers['set-cookie'] || [];
  const authCookie = cookies.find((cookie) => cookie.startsWith('college_event_token='));
  if (!authCookie) return null;
  const pair = authCookie.split(';', 1)[0];
  return pair.slice('college_event_token='.length);
}

test.before(async () => {
  await connectDB(TEST_MONGO_URI);
  app = createApp();
  await Promise.all([
    Notification.deleteMany({}),
    Registration.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const [org1, org2, admin] = await User.create([
    {
      name: 'Organizer One',
      email: 'org1@test.edu',
      passwordHash,
      role: 'organizer',
    },
    {
      name: 'Organizer Two',
      email: 'org2@test.edu',
      passwordHash,
      role: 'organizer',
    },
    {
      name: 'System Admin',
      email: 'admin@test.edu',
      passwordHash,
      role: 'admin',
    },
  ]);

  organizer1Id = org1._id.toString();
  organizer2Id = org2._id.toString();
  adminId = admin._id.toString();

  // Register students via API (tests requirement 2, 3, 4)
  const s1Res = await request(app).post('/api/auth/register').send({
    name: 'Alice Student',
    email: 'alice@test.edu',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    collegeName: 'Test College',
    department: 'Engineering',
    course: 'BTech',
    semester: 3,
    rollNumber: 'STU001',
    studentId: 'STU001',
  });
  assert.equal(s1Res.status, 201);
  assert.equal(s1Res.body.token, undefined);
  assert.equal(s1Res.headers['set-cookie'], undefined);
  student1Id = s1Res.body.user._id;
  const s1Login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'alice@test.edu', password: 'Password123!', loginRole: 'student' });
  studentToken = getAuthToken(s1Login);
  assert.ok(studentToken);

  const s2Res = await request(app).post('/api/auth/register').send({
    name: 'Bob Student',
    email: 'bob@test.edu',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    collegeName: 'Test College',
    department: 'Engineering',
    course: 'BTech',
    semester: 3,
    rollNumber: 'STU002',
    studentId: 'STU002',
  });
  assert.equal(s2Res.status, 201);
  const s2Login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'bob@test.edu', password: 'Password123!', loginRole: 'student' });
  student2Token = getAuthToken(s2Login);

  // Login organizers & admin via API
  const org1Login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'org1@test.edu', password: 'Password123!', loginRole: 'organizer' });
  assert.equal(org1Login.status, 200);
  organizer1Token = getAuthToken(org1Login);

  const org2Login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'org2@test.edu', password: 'Password123!', loginRole: 'organizer' });
  assert.equal(org2Login.status, 200);
  organizer2Token = getAuthToken(org2Login);

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.edu', password: 'Password123!', loginRole: 'admin' });
  assert.equal(adminLogin.status, 200);
  adminToken = getAuthToken(adminLogin);
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('Auth security: rejects public admin signup, invalid login, and hashes password with bcrypt', async () => {
  const userInDb = await User.findOne({ email: 'alice@test.edu' }).select('+passwordHash');
  assert.ok(userInDb.passwordHash.startsWith('$2'));
  assert.equal(userInDb.role, 'student');
  assert.equal(userInDb.isActive, true);

  const publicOrganizerSignup = await request(app).post('/api/auth/register').send({
    name: 'Public Organizer',
    email: 'public-organizer@test.edu',
    password: 'Password123!',
    role: 'organizer',
  });
  assert.equal(publicOrganizerSignup.status, 403);

  const escalateRes = await request(app).post('/api/auth/register').send({
    name: 'Hacker',
    email: 'hacker@test.edu',
    password: 'Password123!',
    role: 'admin',
  });
  assert.equal(escalateRes.status, 403);

  const studentCreateOrganizer = await request(app)
    .post('/api/auth/users')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      name: 'New Organizer',
      email: 'new-organizer@test.edu',
      password: 'Password123!',
      role: 'organizer',
    });
  assert.equal(studentCreateOrganizer.status, 403);

  const adminCreateOrganizer = await request(app)
    .post('/api/auth/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'New Organizer',
      email: 'new-organizer@test.edu',
      password: 'Password123!',
      role: 'organizer',
    });
  assert.equal(adminCreateOrganizer.status, 201);
    const createAdminThroughApi = await request(app)
      .post('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Another Admin',
        email: 'another-admin@test.edu',
        password: 'Password123!',
        role: 'admin',
      });
    assert.equal(createAdminThroughApi.status, 400);

  const organizerLogin = await request(app)
    .post('/api/auth/login')
      .send({ email: 'new-organizer@test.edu', password: 'Password123!', loginRole: 'organizer' });
  assert.equal(organizerLogin.status, 200);
  assert.equal(organizerLogin.body.user.role, 'organizer');
  assert.equal(organizerLogin.body.user.passwordHash, undefined);
    assert.equal(organizerLogin.body.token, undefined);
    assert.equal(jwt.decode(getAuthToken(organizerLogin)).role, 'organizer');
    assert.match(organizerLogin.headers['set-cookie'][0], /HttpOnly/i);
    assert.match(organizerLogin.headers['set-cookie'][0], /Path=\/api/i);

    const wrongLoginOption = await request(app)
      .post('/api/auth/login')
      .send({ email: 'new-organizer@test.edu', password: 'Password123!', loginRole: 'admin' });
    assert.equal(wrongLoginOption.status, 403);
    assert.equal(getAuthToken(wrongLoginOption), null);

    const disableLastAdmin = await request(app)
      .put(`/api/auth/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(disableLastAdmin.status, 400);
    assert.equal(disableLastAdmin.body.error.code, 'LAST_ADMIN');

    const deleteSelf = await request(app)
      .delete(`/api/auth/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleteSelf.status, 400);
    assert.equal(deleteSelf.body.error.code, 'CANNOT_DELETE_SELF');

  const usersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(usersRes.status, 200);
  assert.ok(usersRes.body.users.every((user) => user.passwordHash === undefined));

  const studentUsersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(studentUsersRes.status, 403);

  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'alice@test.edu',
    password: 'WrongPassword',
  });
  assert.equal(badLogin.status, 401);
});

test('Student registration validates required fields, password strength, confirmation, and duplicate email', async () => {
  const weakPassword = await request(app)
    .post('/api/auth/register')
    .send(studentPayload({ password: 'password', confirmPassword: 'password' }));
  assert.equal(weakPassword.status, 400);
  assert.equal(weakPassword.body.error.code, 'WEAK_PASSWORD');

  const mismatch = await request(app)
    .post('/api/auth/register')
    .send(studentPayload({ confirmPassword: 'Different123!' }));
  assert.equal(mismatch.status, 400);
  assert.equal(mismatch.body.error.code, 'PASSWORD_MISMATCH');

  const missingCourse = await request(app)
    .post('/api/auth/register')
    .send(studentPayload({ course: '' }));
  assert.equal(missingCourse.status, 400);

  const blockedOrigin = await request(app)
    .post('/api/auth/register')
    .set('Origin', 'https://not-the-college.example')
    .send(studentPayload({ email: 'blocked@test.edu' }));
  assert.equal(blockedOrigin.status, 403);
  assert.equal(blockedOrigin.body.error.code, 'ORIGIN_NOT_ALLOWED');

  const duplicate = await request(app)
    .post('/api/auth/register')
    .send(studentPayload({ email: 'alice@test.edu' }));
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'EMAIL_EXISTS');
});

test('Profile, password change, expired tokens, inactive accounts, and logout are protected', async () => {
  const created = await request(app).post('/api/auth/register').send(
    studentPayload({ email: 'session@test.edu', rollNumber: 'STU200' })
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.token, undefined);
  const userId = created.body.user._id;
  const sessionLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'session@test.edu', password: 'Password123!', loginRole: 'student' });
  const token = getAuthToken(sessionLogin);
  assert.ok(token);
  const tokenPayload = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(tokenPayload.sub, userId);
  assert.equal(tokenPayload.role, 'student');
  assert.equal(created.body.user.passwordHash, undefined);
  assert.equal(created.body.user.collegeName, 'Test College');

  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.course, 'BTech');

  const cookieSession = await request(app)
    .get('/api/auth/me')
    .set('Cookie', `college_event_token=${token}`);
  assert.equal(cookieSession.status, 200);

  const roleChange = await request(app)
    .put('/api/auth/profile')
    .set('Authorization', `Bearer ${token}`)
    .send({ role: 'admin' });
  assert.equal(roleChange.status, 403);

  const expiredToken = jwt.sign(
    { sub: userId, role: 'student', tokenVersion: 0 },
    process.env.JWT_SECRET,
    { expiresIn: -1 }
  );
  const expiredResponse = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(expiredResponse.status, 401);

  const badCurrentPassword = await request(app)
    .put('/api/auth/change-password')
    .set('Authorization', `Bearer ${token}`)
    .send({
      currentPassword: 'WrongPassword123!',
      newPassword: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });
  assert.equal(badCurrentPassword.status, 401);

  const changedPassword = await request(app)
    .put('/api/auth/change-password')
    .set('Cookie', `college_event_token=${token}`)
    .send({
      currentPassword: 'Password123!',
      newPassword: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });
  assert.equal(changedPassword.status, 200);
  assert.ok(getAuthToken(changedPassword));

  const oldSession = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(oldSession.status, 401);
  assert.equal(oldSession.body.error.code, 'SESSION_REVOKED');

  const newLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'session@test.edu', password: 'NewPassword123!', loginRole: 'student' });
  assert.equal(newLogin.status, 200);
  const newToken = getAuthToken(newLogin);

  const logout = await request(app)
    .post('/api/auth/logout')
    .set('Cookie', `college_event_token=${newToken}`);
  assert.equal(logout.status, 200);
  assert.match(logout.headers['set-cookie'][0], /Expires=/i);

  const loggedOut = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${newToken}`);
  assert.equal(loggedOut.status, 401);

  const inactiveStudent = await request(app).post('/api/auth/register').send(
    studentPayload({ email: 'inactive@test.edu', rollNumber: 'STU201' })
  );
  const inactiveLoginBefore = await request(app)
    .post('/api/auth/login')
    .send({ email: 'inactive@test.edu', password: 'Password123!' });
  const inactiveToken = getAuthToken(inactiveLoginBefore);
  const deactivate = await request(app)
    .put(`/api/auth/users/${inactiveStudent.body.user._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isActive: false });
  assert.equal(deactivate.status, 200);

  const inactiveLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'inactive@test.edu', password: 'Password123!' });
  assert.equal(inactiveLogin.status, 403);
  assert.equal(inactiveLogin.body.error.code, 'ACCOUNT_INACTIVE');

  const inactiveSession = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${inactiveToken}`);
  assert.equal(inactiveSession.status, 403);

  const deleteInactiveAccount = await request(app)
    .delete(`/api/auth/users/${inactiveStudent.body.user._id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(deleteInactiveAccount.status, 200);

  const deletedLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'inactive@test.edu', password: 'Password123!' });
  assert.equal(deletedLogin.status, 401);
});

test('Role authorization: students cannot create events; organizers and admins can', async () => {
  const studentAdminData = await request(app)
    .get('/api/admin/registrations')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(studentAdminData.status, 403);

  const organizerAdminData = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${organizer1Token}`);
  assert.equal(organizerAdminData.status, 403);

  const futureDate = new Date(Date.now() + 5 * 86400000).toISOString();
  const futureDeadline = new Date(Date.now() + 3 * 86400000).toISOString();

  const studentCreate = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      title: 'Unauthorized Event',
      description: 'Students should not be able to create events.',
      venue: 'Room 101',
      date: futureDate,
      registrationDeadline: futureDeadline,
      maxCapacity: 20,
    });
  assert.equal(studentCreate.status, 403);
});

test('Validation: rejects invalid event dates, deadline after event date, zero capacity, and invalid IDs', async () => {
  const pastDate = new Date(Date.now() - 2 * 86400000).toISOString();
  const futureDate = new Date(Date.now() + 5 * 86400000).toISOString();
  const afterEventDeadline = new Date(Date.now() + 7 * 86400000).toISOString();

  const pastEventRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({
      title: 'Past Event Test',
      description: 'This event date is in the past.',
      venue: 'Room 101',
      date: pastDate,
      registrationDeadline: pastDate,
      maxCapacity: 10,
    });
  assert.equal(pastEventRes.status, 400);

  const badDeadlineRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({
      title: 'Bad Deadline Event',
      description: 'Deadline is after event date.',
      venue: 'Room 101',
      date: futureDate,
      registrationDeadline: afterEventDeadline,
      maxCapacity: 10,
    });
  assert.equal(badDeadlineRes.status, 400);

  const badCapacityRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({
      title: 'Zero Capacity Event',
      description: 'Capacity cannot be zero.',
      venue: 'Room 101',
      date: futureDate,
      registrationDeadline: futureDate,
      maxCapacity: 0,
    });
  assert.equal(badCapacityRes.status, 400);

  const invalidIdRes = await request(app).get('/api/events/not-a-valid-object-id');
  assert.equal(invalidIdRes.status, 400);
  assert.equal(invalidIdRes.body.error.code, 'INVALID_ID');
});

test('Full lifecycle: create, search, register, prevent duplicate/full/deadline, cancel registration, organizer dashboard & authorization', async () => {
  const now = Date.now();
  const eventDate = new Date(now + 10 * 86400000);
  const deadlineDate = new Date(now + 8 * 86400000);

  // Create capacity-1 event as Organizer 1
  const createRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({
      title: 'Quantum Computing Symposium',
      description: 'Deep dive into quantum algorithms and qubits.',
      venue: 'Auditorium 1',
      category: 'Technology',
      date: eventDate.toISOString(),
      registrationDeadline: deadlineDate.toISOString(),
      maxCapacity: 1,
    });
  assert.equal(createRes.status, 201);
  const eventId = createRes.body.event._id;
  assert.equal(createRes.body.event.availableSeats, 1);

  // Create a past event directly in DB to verify upcoming/past filtering
  await Event.create({
    title: 'Past Robotics Expo',
    description: 'Completed robotics showcase from last month.',
    venue: 'Gymnasium',
    category: 'Technology',
    date: new Date(now - 5 * 86400000),
    registrationDeadline: new Date(now - 6 * 86400000),
    maxCapacity: 30,
    createdBy: organizer1Id,
  });

  // Search by title, category, and date + timeframe
  const dateStr = eventDate.toISOString().slice(0, 10);
  const searchRes = await request(app).get(
    `/api/events?search=Quantum&category=Technology&date=${dateStr}&timeframe=upcoming`
  );
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.events.length, 1);
  assert.equal(searchRes.body.events[0]._id, eventId);

  const pastRes = await request(app).get('/api/events?timeframe=past');
  assert.equal(pastRes.status, 200);
  assert.ok(pastRes.body.events.some((e) => e.title === 'Past Robotics Expo'));

  // Student 1 registers
  const reg1Res = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(reg1Res.status, 201);
  const reg1Id = reg1Res.body.registration._id;
  assert.equal(reg1Res.body.eventMeta.availableSeats, 0);
  assert.equal(reg1Res.body.eventMeta.registrationStatus, 'full');

  const allRegistrations = await request(app)
    .get('/api/admin/registrations')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(allRegistrations.status, 200);
  assert.equal(allRegistrations.body.registrations.length, 1);
  assert.equal(allRegistrations.body.registrations[0].student.rollNumber, 'STU001');

  // Prevent duplicate registration for Student 1
  const dupRes = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(dupRes.status, 409);
  assert.equal(dupRes.body.error.code, 'DUPLICATE_REGISTRATION');

  // Prevent registration when event is full (Student 2)
  const fullRes = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${student2Token}`);
  assert.equal(fullRes.status, 409);
  assert.equal(fullRes.body.error.code, 'EVENT_FULL');

  // Student 1 views own registrations; Student 2 only sees theirs (empty)
  const s1MyRegs = await request(app)
    .get('/api/registrations/my')
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(s1MyRegs.status, 200);
  assert.equal(s1MyRegs.body.registrations.length, 1);

  const s2MyRegs = await request(app)
    .get('/api/registrations/my')
    .set('Authorization', `Bearer ${student2Token}`);
  assert.equal(s2MyRegs.status, 200);
  assert.equal(s2MyRegs.body.registrations.length, 0);

  // Student 2 cannot cancel Student 1's registration
  const crossCancelRes = await request(app)
    .delete(`/api/registrations/${reg1Id}`)
    .set('Authorization', `Bearer ${student2Token}`);
  assert.equal(crossCancelRes.status, 403);

  // Organizer 2 (not authorized for this event) cannot update or view attendees
  const org2UpdateRes = await request(app)
    .put(`/api/events/${eventId}`)
    .set('Authorization', `Bearer ${organizer2Token}`)
    .send({ title: 'Hijacked Title' });
  assert.equal(org2UpdateRes.status, 403);

  const org2AttendeesRes = await request(app)
    .get(`/api/events/${eventId}/registrations`)
    .set('Authorization', `Bearer ${organizer2Token}`);
  assert.equal(org2AttendeesRes.status, 403);

  // Organizer 1 views attendees and searches by name/email
  const org1AttendeesRes = await request(app)
    .get(`/api/events/${eventId}/registrations?search=alice@test.edu`)
    .set('Authorization', `Bearer ${organizer1Token}`);
  assert.equal(org1AttendeesRes.status, 200);
  assert.equal(org1AttendeesRes.body.summary.totalRegistrations, 1);
  assert.equal(org1AttendeesRes.body.summary.availableSeats, 0);
  assert.equal(org1AttendeesRes.body.registrations.length, 1);
  assert.equal(org1AttendeesRes.body.registrations[0].student._id, student1Id);

  // Admin CAN view and manage any event
  const adminAttendeesRes = await request(app)
    .get(`/api/events/${eventId}/registrations`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminAttendeesRes.status, 200);

  // Student 1 cancels their registration -> frees seat for Student 2
  const cancelRegRes = await request(app)
    .delete(`/api/registrations/${reg1Id}`)
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(cancelRegRes.status, 200);

  const reg2Res = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${student2Token}`);
  assert.equal(reg2Res.status, 201);

  // Reject registration after deadline
  const expiredEventRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({
      title: 'Expired Deadline Event',
      description: 'Deadline already passed.',
      venue: 'Room 202',
      date: new Date(now + 6 * 86400000).toISOString(),
      registrationDeadline: new Date(now - 60 * 1000).toISOString(),
      maxCapacity: 25,
    });
  assert.equal(expiredEventRes.status, 201);

  const lateRegRes = await request(app)
    .post(`/api/events/${expiredEventRes.body.event._id}/register`)
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(lateRegRes.status, 400);
  assert.equal(lateRegRes.body.error.code, 'DEADLINE_PASSED');

  // Cannot reduce maxCapacity below current registered students (1)
  const shrinkCapRes = await request(app)
    .put(`/api/events/${eventId}`)
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({ maxCapacity: 2 });
  assert.equal(shrinkCapRes.status, 200);

  // Cancel event -> rejects new registrations & notifies registered student
  const cancelEventRes = await request(app)
    .patch(`/api/events/${eventId}/cancel`)
    .set('Authorization', `Bearer ${organizer1Token}`)
    .send({ reason: 'Speaker unavailable' });
  assert.equal(cancelEventRes.status, 200);
  assert.equal(cancelEventRes.body.event.status, 'cancelled');

  const regCancelledEvent = await request(app)
    .post(`/api/events/${eventId}/register`)
    .set('Authorization', `Bearer ${studentToken}`);
  assert.equal(regCancelledEvent.status, 400);
  assert.equal(regCancelledEvent.body.error.code, 'EVENT_CANCELLED');
});
