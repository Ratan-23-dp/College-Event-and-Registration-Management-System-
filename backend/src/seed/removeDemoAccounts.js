require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { User } = require('../models/User');
const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { Notification } = require('../models/Notification');

const demoEmails = [
  'gandharv@college.edu',
  'ananya@college.edu',
  'rohan@college.edu',
  'sarah.organizer@college.edu',
  'cultural.organizer@college.edu',
  'admin@college.edu',
];

async function removeDemoAccounts() {
  await connectDB();

  const demoUsers = await User.find({ email: { $in: demoEmails } }).select('_id role');
  if (demoUsers.length === 0) {
    console.log('No old demo accounts found.');
    return;
  }

  const demoIds = demoUsers.map((user) => user._id);
  const realEventOwner = await User.findOne({
    role: { $in: ['organizer', 'admin'] },
    _id: { $nin: demoIds },
  }).sort({ createdAt: 1 });
  const eventsToReassign = await Event.countDocuments({ createdBy: { $in: demoIds } });

  if (eventsToReassign > 0 && !realEventOwner) {
    throw new Error('Create an admin account before removing demo accounts that own events.');
  }

  if (eventsToReassign > 0) {
    await Event.updateMany(
      { createdBy: { $in: demoIds } },
      {
        $set: {
          createdBy: realEventOwner._id,
          organizerName: realEventOwner.name,
        },
      }
    );
  }

  await Promise.all([
    Registration.deleteMany({ student: { $in: demoIds } }),
    Notification.deleteMany({ user: { $in: demoIds } }),
    Event.updateMany(
      { authorizedOrganizers: { $in: demoIds } },
      { $pull: { authorizedOrganizers: { $in: demoIds } } }
    ),
  ]);
  await User.deleteMany({ _id: { $in: demoIds } });

  console.log(`Removed ${demoUsers.length} old demo account(s). Sample events were kept.`);
}

removeDemoAccounts()
  .catch((err) => {
    console.error('Could not remove demo accounts:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
