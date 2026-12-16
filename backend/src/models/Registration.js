const mongoose = require('mongoose');

const REGISTRATION_STATUSES = ['registered', 'cancelled'];

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: REGISTRATION_STATUSES,
        message: 'Status must be registered or cancelled',
      },
      default: 'registered',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    certificateIssued: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate active registrations at the database level while allowing re-registration if previously cancelled
registrationSchema.index(
  { event: 1, student: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'registered' },
  }
);

const Registration = mongoose.model('Registration', registrationSchema);

module.exports = { Registration, REGISTRATION_STATUSES };
