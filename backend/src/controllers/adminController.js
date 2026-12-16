const { Registration } = require('../models/Registration');

async function getAllRegistrations(_req, res, next) {
  try {
    const registrations = await Registration.find()
      .populate('student', 'name email role collegeName department course semester rollNumber')
      .populate('event', 'title date venue status')
      .sort({ registeredAt: -1 });

    return res.status(200).json({ registrations });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAllRegistrations };
