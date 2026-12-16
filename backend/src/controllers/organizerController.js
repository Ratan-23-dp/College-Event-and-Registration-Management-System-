const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { AppError } = require('../utils/AppError');
const { computeEventMeta, isEventAuthorized } = require('../utils/eventStatus');

async function getEventRegistrations(req, res, next) {
  try {
    const event = await Event.findById(req.params.id).populate('createdBy', 'name email role');
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (!isEventAuthorized(event, req.user)) {
      throw new AppError(
        'You are not authorized to view registrations for this event',
        403,
        'FORBIDDEN'
      );
    }

    const statusFilter = req.query.status || 'registered';
    const search = req.query.search ? String(req.query.search).trim().toLowerCase() : '';

    const regQuery = { event: event._id };
    if (statusFilter !== 'all') {
      regQuery.status = statusFilter;
    }

    const allActiveCount = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    const registrations = await Registration.find(regQuery)
      .populate(
        'student',
        'name username email collegeName department course semester rollNumber studentId role'
      )
      .sort({ registeredAt: -1 });

    const filtered = registrations.filter((reg) => {
      if (!reg.student) return false;
      if (!search) return true;
      const nameMatch = (reg.student.name || '').toLowerCase().includes(search);
      const emailMatch = (reg.student.email || '').toLowerCase().includes(search);
      const rollNumber = reg.student.rollNumber || reg.student.studentId || '';
      return (
        nameMatch ||
        emailMatch ||
        rollNumber.toLowerCase().includes(search)
      );
    });

    const meta = computeEventMeta(event, allActiveCount);

    return res.status(200).json({
      event: {
        ...event.toJSON(),
        ...meta,
      },
      summary: {
        totalRegistrations: allActiveCount,
        matchedRegistrations: filtered.length,
        availableSeats: meta.availableSeats,
        maxCapacity: event.maxCapacity,
        registrationStatus: meta.registrationStatus,
        occupancyRate: event.maxCapacity
          ? Math.round((allActiveCount / event.maxCapacity) * 100)
          : 0,
      },
      registrations: filtered,
    });
  } catch (err) {
    return next(err);
  }
}

async function getOrganizerDashboard(req, res, next) {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : {
            $or: [{ createdBy: req.user._id }, { authorizedOrganizers: req.user._id }],
          };

    const events = await Event.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ date: 1 });

    const eventIds = events.map((e) => e._id);
    const counts = await Registration.aggregate([
      { $match: { event: { $in: eventIds }, status: 'registered' } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const now = new Date();
    let totalRegistrations = 0;
    let totalCapacity = 0;
    let upcomingEvents = 0;

    const enrichedEvents = events.map((ev) => {
      const regCount = countMap.get(ev._id.toString()) || 0;
      const meta = computeEventMeta(ev, regCount, now);
      totalRegistrations += regCount;
      totalCapacity += ev.maxCapacity;
      if (!meta.isPast && ev.status === 'active') {
        upcomingEvents += 1;
      }
      return {
        ...ev.toJSON(),
        ...meta,
        canManage: true,
      };
    });

    return res.status(200).json({
      summary: {
        totalEvents: enrichedEvents.length,
        upcomingEvents,
        totalRegistrations,
        totalCapacity,
        availableSeats: Math.max(0, totalCapacity - totalRegistrations),
      },
      events: enrichedEvents,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEventRegistrations,
  getOrganizerDashboard,
};
