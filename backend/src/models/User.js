const mongoose = require('mongoose');

const USER_ROLES = ['student', 'organizer', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    username: {
      type: String,
      trim: true,
      maxlength: [50, 'Username cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be student, organizer, or admin',
      },
      default: 'student',
    },
    department: {
      type: String,
      trim: true,
      default: 'Computer Science',
      required() {
        return this.role === 'student' && this.isNew;
      },
    },
    collegeName: {
      type: String,
      trim: true,
      maxlength: [150, 'College name cannot exceed 150 characters'],
      required() {
        return this.role === 'student' && this.isNew;
      },
    },
    course: {
      type: String,
      trim: true,
      maxlength: [100, 'Course cannot exceed 100 characters'],
      required() {
        return this.role === 'student' && this.isNew;
      },
    },
    semester: {
      type: Number,
      min: [1, 'Semester must be between 1 and 12'],
      max: [12, 'Semester must be between 1 and 12'],
      validate: {
        validator: Number.isInteger,
        message: 'Semester must be a whole number',
      },
      required() {
        return this.role === 'student' && this.isNew;
      },
    },
    rollNumber: {
      type: String,
      trim: true,
      maxlength: [50, 'Roll number cannot exceed 50 characters'],
      required() {
        return this.role === 'student' && this.isNew;
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    studentId: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ name: 'text', email: 'text' });

const User = mongoose.model('User', userSchema);

module.exports = { User, USER_ROLES };
