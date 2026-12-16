function computeEventMeta(event, registeredCount = 0, now = new Date()) {
  const eventDate = new Date(event.date);
  const deadline = new Date(event.registrationDeadline);
  const isPast = eventDate < now;
  const isDeadlinePassed = deadline < now;
  const availableSeats = Math.max(0, event.maxCapacity - registeredCount);
  const isFull = registeredCount >= event.maxCapacity;

  let registrationStatus = 'open';
  if (event.status === 'cancelled') {
    registrationStatus = 'cancelled';
  } else if (isPast) {
    registrationStatus = 'completed';
  } else if (isDeadlinePassed) {
    registrationStatus = 'deadline_passed';
  } else if (isFull) {
    registrationStatus = 'full';
  }

  return {
    registeredCount,
    availableSeats,
    isFull,
    isPast,
    isDeadlinePassed,
    timeframe: isPast ? 'past' : 'upcoming',
    registrationStatus,
    canRegister: registrationStatus === 'open',
  };
}

function isEventAuthorized(event, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'organizer') return false;

  const userId = user._id.toString();
  const creatorId =
    event.createdBy && event.createdBy._id
      ? event.createdBy._id.toString()
      : event.createdBy?.toString();

  if (creatorId === userId) return true;

  const extraOrganizers = Array.isArray(event.authorizedOrganizers)
    ? event.authorizedOrganizers
    : [];

  return extraOrganizers.some((orgId) => {
    const idStr = orgId && orgId._id ? orgId._id.toString() : orgId?.toString();
    return idStr === userId;
  });
}

module.exports = {
  computeEventMeta,
  isEventAuthorized,
};
