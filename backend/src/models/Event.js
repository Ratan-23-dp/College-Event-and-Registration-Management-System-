const mongoose = require('mongoose');

const EVENT_STATUSES = ['active', 'cancelled'];
const EVENT_CATEGORIES = [
  'Technology',
  'Cultural',
  'Workshop',
  'Academic',
  'Sports',
  'Career',
  'General',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters'],
      maxlength: [160, 'Event title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Event description must be at least 10 characters'],
      maxlength: [4000, 'Event description cannot exceed 4000 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
      maxlength: [200, 'Venue cannot exceed 200 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    level: {
      type: String,
      trim: true,
      default: 'All Levels',
      maxlength: [40, 'Level cannot exceed 40 characters'],
    },
    tags: {
      type: [String],
      default: [],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    timeDisplay: {
      type: String,
      trim: true,
      default: '10:00 AM - 4:00 PM',
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Maximum capacity must be at least 1'],
      max: [100000, 'Maximum capacity cannot exceed 100000'],
      validate: {
        validator: Number.isInteger,
        message: 'Maximum capacity must be a whole number',
      },
    },
    learningHours: {
      type: Number,
      default: 4,
      min: [0, 'Learning hours cannot be negative'],
    },
    rating: {
      type: Number,
      default: 4.8,
      min: [0, 'Rating cannot be negative'],
      max: [5, 'Rating cannot exceed 5'],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    organizerName: {
      type: String,
      trim: true,
      default: 'College Organizer',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorizedOrganizers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: {
        values: EVENT_STATUSES,
        message: 'Event status must be active or cancelled',
      },
      default: 'active',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      trim: true,
      default: '',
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

eventSchema.index({ date: 1, status: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ title: 'text', description: 'text', category: 'text', venue: 'text' });

const Event = mongoose.model('Event', eventSchema);

module.exports = { Event, EVENT_STATUSES, EVENT_CATEGORIES };
