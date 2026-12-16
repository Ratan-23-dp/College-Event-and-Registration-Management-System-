const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { Notification } = require('../models/Notification');
const { AppError } = require('../utils/AppError');
const { computeEventMeta, isEventAuthorized } = require('../utils/eventStatus');
const { validateEventPayload } = require('../utils/validators');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getRegistrationCountsMap(eventIds) {
  if (!eventIds.length) return new Map();
  const counts = await Registration.aggregate([
    { $match: { event: { $in: eventIds }, status: 'registered' } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);
  const map = new Map();
  for (const item of counts) {
    map.set(item._id.toString(), item.count);
  }
  return map;
}

async function getStudentRegistrationsMap(studentId, eventIds) {
  const map = new Map();
  if (!studentId || !eventIds.length) return map;
  const regs = await Registration.find({
    student: studentId,
    event: { $in: eventIds },
    status: 'registered',
  }).select('_id event registeredAt');
  for (const reg of regs) {
    map.set(reg.event.toString(), reg);
  }
  return map;
}

function formatEventWithMeta(eventDoc, countMap, myRegMap, user, now) {
  const event = eventDoc.toJSON ? eventDoc.toJSON() : eventDoc;
  const idStr = event._id.toString();
  const registeredCount = countMap.get(idStr) || 0;
  const meta = computeEventMeta(event, registeredCount, now);
  const myReg = myRegMap.get(idStr) || null;

  return {
    ...event,
    ...meta,
    isRegistered: Boolean(myReg),
    myRegistrationId: myReg ? myReg._id : null,
    canManage: isEventAuthorized(event, user),
  };
}

async function createEvent(req, res, next) {
  try {
    const {
      title,
      description,
      venue,
      category,
      level,
      tags,
      date,
      timeDisplay,
      registrationDeadline,
      maxCapacity,
      learningHours,
      rating,
      isFeatured,
      organizerName,
      authorizedOrganizers,
    } = req.body;

    if (!title || !description || !venue || !date || !registrationDeadline || maxCapacity === undefined) {
      throw new AppError(
        'title, description, venue, date, registrationDeadline, and maxCapacity are required',
        400,
        'VALIDATION_ERROR'
      );
    }

    const { effectiveDate, effectiveDeadline } = validateEventPayload(req.body, { isUpdate: false });

    const normalizedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
      ? tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const event = await Event.create({
      title: String(title).trim(),
      description: String(description).trim(),
      venue: String(venue).trim(),
      category: category ? String(category).trim() : 'General',
      level: level ? String(level).trim() : 'All Levels',
      tags: normalizedTags,
      date: effectiveDate,
      timeDisplay: timeDisplay ? String(timeDisplay).trim() : '10:00 AM - 4:00 PM',
      registrationDeadline: effectiveDeadline,
      maxCapacity: Number(maxCapacity),
      learningHours: learningHours !== undefined ? Number(learningHours) : 4,
      rating: rating !== undefined ? Number(rating) : 4.8,
      isFeatured: Boolean(isFeatured),
      organizerName: organizerName ? String(organizerName).trim() : req.user.name,
      createdBy: req.user._id,
      authorizedOrganizers: Array.isArray(authorizedOrganizers) ? authorizedOrganizers : [],
    });

    const populated = await Event.findById(event._id).populate('createdBy', 'name email role');
    const meta = computeEventMeta(populated, 0);

    return res.status(201).json({
      message: 'Event created successfully',
      event: {
        ...populated.toJSON(),
        ...meta,
        isRegistered: false,
        myRegistrationId: null,
        canManage: true,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listEvents(req, res, next) {
  try {
    const { search, category, date, timeframe, status, featured, mine } = req.query;
    const now = new Date();
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { venue: regex },
        { tags: regex },
        { organizerName: regex },
      ];
    }

    if (category && String(category).trim() && String(category).toLowerCase() !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
    }

    if (date && String(date).trim()) {
      const parsedDay = new Date(String(date).trim());
      if (Number.isNaN(parsedDay.getTime())) {
        throw new AppError('Invalid date filter. Use YYYY-MM-DD format.', 400, 'INVALID_DATE');
      }
      const startOfDay = new Date(parsedDay);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(parsedDay);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    if (timeframe === 'upcoming') {
      filter.date = { ...(filter.date || {}), $gte: now };
      if (!status) {
        filter.status = 'active';
      }
    } else if (timeframe === 'past') {
      filter.date = { ...(filter.date || {}), $lt: now };
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (mine === 'true' && req.user) {
      if (req.user.role !== 'admin') {
        filter.$and = [
          ...(filter.$and || []),
          {
            $or: [
              { createdBy: req.user._id },
              { authorizedOrganizers: req.user._id },
            ],
          },
        ];
      }
    }

    const sortOrder = timeframe === 'past' ? { date: -1 } : { date: 1 };
    const events = await Event.find(filter)
      .populate('createdBy', 'name email role')
      .sort(sortOrder);

    const eventIds = events.map((e) => e._id);
    const [countMap, myRegMap] = await Promise.all([
      getRegistrationCountsMap(eventIds),
      getStudentRegistrationsMap(req.user?._id, eventIds),
    ]);

    const enriched = events.map((ev) =>
      formatEventWithMeta(ev, countMap, myRegMap, req.user, now)
    );

    const upcomingEvents = enriched.filter((e) => !e.isPast && e.status === 'active');
    const pastEvents = enriched.filter((e) => e.isPast);

    return res.status(200).json({
      events: enriched,
      summary: {
        total: enriched.length,
        upcoming: upcomingEvents.length,
        past: pastEvents.length,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name email role');
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const now = new Date();
    const [countMap, myRegMap] = await Promise.all([
      getRegistrationCountsMap([event._id]),
      getStudentRegistrationsMap(req.user?._id, [event._id]),
    ]);

    return res.status(200).json({
      event: formatEventWithMeta(event, countMap, myRegMap, req.user, now),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (!isEventAuthorized(event, req.user)) {
      throw new AppError(
        'You are not authorized to manage this event',
        403,
        'FORBIDDEN'
      );
    }

    const currentRegisteredCount = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    const { effectiveDate, effectiveDeadline } = validateEventPayload(req.body, {
      isUpdate: true,
      existingEvent: event,
      currentRegisteredCount,
    });

    const updatableFields = [
      'title',
      'description',
      'venue',
      'category',
      'level',
      'timeDisplay',
      'maxCapacity',
      'learningHours',
      'rating',
      'isFeatured',
      'organizerName',
      'authorizedOrganizers',
      'cancelReason',
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    }

    if (req.body.tags !== undefined) {
      event.tags = Array.isArray(req.body.tags)
        ? req.body.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    event.date = effectiveDate;
    event.registrationDeadline = effectiveDeadline;

    const wasActive = event.status === 'active';
    if (req.body.status !== undefined) {
      if (!['active', 'cancelled'].includes(req.body.status)) {
        throw new AppError('Status must be active or cancelled', 400, 'VALIDATION_ERROR');
      }
      event.status = req.body.status;
      if (req.body.status === 'cancelled' && wasActive) {
        event.cancelledAt = new Date();
      } else if (req.body.status === 'active') {
        event.cancelledAt = null;
        event.cancelReason = '';
      }
    }

    await event.save();

    if (wasActive && event.status === 'cancelled') {
      const regs = await Registration.find({ event: event._id, status: 'registered' }).select('student');
      if (regs.length > 0) {
        await Notification.insertMany(
          regs.map((r) => ({
            user: r.student,
            title: `Event Cancelled: ${event.title}`,
            message: event.cancelReason
              ? `The event "${event.title}" has been cancelled. Reason: ${event.cancelReason}`
              : `The event "${event.title}" has been cancelled by the organizer.`,
            type: 'event_update',
            event: event._id,
          }))
        );
      }
    }

    const populated = await Event.findById(event._id).populate('createdBy', 'name email role');
    const meta = computeEventMeta(populated, currentRegisteredCount);

    return res.status(200).json({
      message: 'Event updated successfully',
      event: {
        ...populated.toJSON(),
        ...meta,
        canManage: true,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (!isEventAuthorized(event, req.user)) {
      throw new AppError(
        'You are not authorized to cancel this event',
        403,
        'FORBIDDEN'
      );
    }

    if (event.status === 'cancelled') {
      throw new AppError('Event is already cancelled', 400, 'ALREADY_CANCELLED');
    }

    event.status = 'cancelled';
    event.cancelledAt = new Date();
    event.cancelReason = req.body?.reason ? String(req.body.reason).trim() : '';
    await event.save();

    const regs = await Registration.find({ event: event._id, status: 'registered' }).select('student');
    if (regs.length > 0) {
      await Notification.insertMany(
        regs.map((r) => ({
          user: r.student,
          title: `Event Cancelled: ${event.title}`,
          message: event.cancelReason
            ? `The event "${event.title}" has been cancelled. Reason: ${event.cancelReason}`
            : `The event "${event.title}" has been cancelled by the organizer.`,
          type: 'event_update',
          event: event._id,
        }))
      );
    }

    const currentRegisteredCount = regs.length;
    const meta = computeEventMeta(event, currentRegisteredCount);

    return res.status(200).json({
      message: 'Event cancelled successfully',
      event: {
        ...event.toJSON(),
        ...meta,
        canManage: true,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createEvent,
  listEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  getRegistrationCountsMap,
};
