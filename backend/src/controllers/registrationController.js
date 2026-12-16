const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { Notification } = require('../models/Notification');
const { AppError } = require('../utils/AppError');
const { computeEventMeta } = require('../utils/eventStatus');

async function registerForEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const now = new Date();

    if (event.status === 'cancelled') {
      throw new AppError('Registration is closed because this event has been cancelled', 400, 'EVENT_CANCELLED');
    }

    if (new Date(event.date) <= now) {
      throw new AppError('Cannot register for a past event', 400, 'EVENT_PAST');
    }

    if (new Date(event.registrationDeadline) < now) {
      throw new AppError('Registration deadline for this event has passed', 400, 'DEADLINE_PASSED');
    }

    const existingRegistration = await Registration.findOne({
      event: event._id,
      student: req.user._id,
      status: 'registered',
    });

    if (existingRegistration) {
      throw new AppError('You are already registered for this event', 409, 'DUPLICATE_REGISTRATION');
    }

    const activeCount = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    if (activeCount >= event.maxCapacity) {
      throw new AppError('Event is full. No seats available.', 409, 'EVENT_FULL');
    }

    const registration = await Registration.create({
      event: event._id,
      student: req.user._id,
      status: 'registered',
      registeredAt: new Date(),
    });

    // Guard against concurrent overbooking
    const updatedCount = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    if (updatedCount > event.maxCapacity) {
      await Registration.findByIdAndDelete(registration._id);
      throw new AppError('Event is full. No seats available.', 409, 'EVENT_FULL');
    }

    await Notification.create({
      user: req.user._id,
      title: `Registration Confirmed: ${event.title}`,
      message: `You are registered for "${event.title}" at ${event.venue} on ${new Date(
        event.date
      ).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`,
      type: 'registration',
      event: event._id,
    });

    const populated = await Registration.findById(registration._id)
      .populate('event')
      .populate(
        'student',
        'name username email collegeName department course semester rollNumber studentId'
      );

    const meta = computeEventMeta(event, updatedCount, now);

    return res.status(201).json({
      message: 'Successfully registered for event',
      registration: populated,
      eventMeta: meta,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyRegistrations(req, res, next) {
  try {
    const statusFilter = req.query.status || 'registered';
    const filter = { student: req.user._id };

    if (statusFilter !== 'all') {
      filter.status = statusFilter;
    }

    const registrations = await Registration.find(filter)
      .populate({
        path: 'event',
        populate: { path: 'createdBy', select: 'name email role' },
      })
      .sort({ registeredAt: -1 });

    const validEventIds = registrations
      .filter((r) => r.event)
      .map((r) => r.event._id);

    const counts = await Registration.aggregate([
      { $match: { event: { $in: validEventIds }, status: 'registered' } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const now = new Date();
    const enriched = registrations
      .filter((r) => r.event)
      .map((reg) => {
        const eventObj = reg.event.toJSON();
        const registeredCount = countMap.get(eventObj._id.toString()) || 0;
        const meta = computeEventMeta(eventObj, registeredCount, now);
        const canCancel =
          reg.status === 'registered' &&
          eventObj.status === 'active' &&
          new Date(eventObj.date) > now;

        return {
          ...reg.toJSON(),
          canCancel,
          event: {
            ...eventObj,
            ...meta,
            isRegistered: reg.status === 'registered',
            myRegistrationId: reg.status === 'registered' ? reg._id : null,
          },
        };
      });

    return res.status(200).json({
      registrations: enriched,
      total: enriched.length,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelRegistration(req, res, next) {
  try {
    const registration = await Registration.findById(req.params.id).populate('event');
    if (!registration) {
      throw new AppError('Registration not found', 404, 'REGISTRATION_NOT_FOUND');
    }

    const isOwner = registration.student.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new AppError(
        'You are only allowed to cancel your own registrations',
        403,
        'FORBIDDEN'
      );
    }

    if (registration.status === 'cancelled') {
      throw new AppError('This registration is already cancelled', 400, 'ALREADY_CANCELLED');
    }

    const now = new Date();
    if (registration.event && new Date(registration.event.date) <= now) {
      throw new AppError(
        'Cannot cancel registration for an event that has already started or completed',
        400,
        'CANCELLATION_NOT_PERMITTED'
      );
    }

    registration.status = 'cancelled';
    registration.cancelledAt = now;
    await registration.save();

    if (registration.event) {
      await Notification.create({
        user: registration.student,
        title: `Registration Cancelled: ${registration.event.title}`,
        message: `Your seat for "${registration.event.title}" has been cancelled.`,
        type: 'cancellation',
        event: registration.event._id,
      });
    }

    return res.status(200).json({
      message: 'Registration cancelled successfully',
      registration,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
};
