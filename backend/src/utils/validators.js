const mongoose = require('mongoose');
const { AppError } = require('./AppError');

function parseValidDate(value, fieldName) {
  const parsed = new Date(value);
  if (!value || Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid ${fieldName}. Provide a valid ISO date.`, 400, 'INVALID_DATE');
  }
  return parsed;
}

function validateEventPayload(payload, { isUpdate = false, existingEvent = null, currentRegisteredCount = 0 } = {}) {
  const now = new Date();

  const effectiveDate =
    payload.date !== undefined
      ? parseValidDate(payload.date, 'event date')
      : existingEvent
      ? new Date(existingEvent.date)
      : null;

  const effectiveDeadline =
    payload.registrationDeadline !== undefined
      ? parseValidDate(payload.registrationDeadline, 'registration deadline')
      : existingEvent
      ? new Date(existingEvent.registrationDeadline)
      : null;

  if (!effectiveDate) {
    throw new AppError('Event date is required', 400, 'VALIDATION_ERROR');
  }
  if (!effectiveDeadline) {
    throw new AppError('Registration deadline is required', 400, 'VALIDATION_ERROR');
  }

  if (!isUpdate && effectiveDate <= now) {
    throw new AppError('Event date must be in the future', 400, 'INVALID_EVENT_DATE');
  }

  if (effectiveDeadline > effectiveDate) {
    throw new AppError(
      'Registration deadline cannot be after the event date',
      400,
      'INVALID_DEADLINE'
    );
  }

  if (payload.maxCapacity !== undefined) {
    const cap = Number(payload.maxCapacity);
    if (!Number.isInteger(cap) || cap < 1) {
      throw new AppError(
        'Maximum capacity must be a positive integer of at least 1',
        400,
        'INVALID_CAPACITY'
      );
    }
    if (isUpdate && cap < currentRegisteredCount) {
      throw new AppError(
        `Maximum capacity (${cap}) cannot be less than current registered students (${currentRegisteredCount})`,
        400,
        'CAPACITY_BELOW_REGISTRATIONS'
      );
    }
  }

  if (payload.authorizedOrganizers !== undefined) {
    if (!Array.isArray(payload.authorizedOrganizers)) {
      throw new AppError('authorizedOrganizers must be an array of user IDs', 400, 'VALIDATION_ERROR');
    }
    for (const id of payload.authorizedOrganizers) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(`Invalid organizer ID in authorizedOrganizers: "${id}"`, 400, 'INVALID_ID');
      }
    }
  }

  return { effectiveDate, effectiveDeadline };
}

module.exports = {
  parseValidDate,
  validateEventPayload,
};
