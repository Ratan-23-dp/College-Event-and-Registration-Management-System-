require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { User } = require('../models/User');
const { Event } = require('../models/Event');
const { Registration } = require('../models/Registration');
const { Notification } = require('../models/Notification');

const oldDemoEmails = [
  'gandharv@college.edu',
  'ananya@college.edu',
  'rohan@college.edu',
  'sarah.organizer@college.edu',
  'cultural.organizer@college.edu',
  'admin@college.edu',
];

async function seed() {
  await connectDB();
  const eventOwner = await User.findOne({
    role: { $in: ['organizer', 'admin'] },
    email: { $nin: oldDemoEmails },
  }).sort({ createdAt: 1 });

  if (!eventOwner) {
    throw new Error('Create an admin or organizer account before adding sample events.');
  }

  await Promise.all([
    Notification.deleteMany({}),
    Registration.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({ email: { $in: oldDemoEmails } }),
  ]);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const events = await Event.create([
    {
      title: 'Blockchain Technology Workshop',
      description: 'Learn the fundamentals of blockchain technology and build your first DApp.',
      venue: 'Tech Lab A',
      category: 'Technology',
      level: 'Intermediate',
      tags: ['Blockchain', 'Cryptocurrency', 'Web3'],
      date: new Date(now + 6 * dayMs),
      timeDisplay: '10:00 AM - 4:00 PM',
      registrationDeadline: new Date(now + 5 * dayMs + 12 * 60 * 60 * 1000),
      maxCapacity: 50,
      learningHours: 6,
      rating: 4.8,
      isFeatured: true,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'Cultural Night 2026',
      description: 'Join us for an evening of cultural performances and celebrations.',
      venue: 'Main Auditorium',
      category: 'Cultural',
      level: 'All Levels',
      tags: ['Dance', 'Music', 'Art'],
      date: new Date(now + 11 * dayMs),
      timeDisplay: '6:00 PM - 10:00 PM',
      registrationDeadline: new Date(now + 10 * dayMs + 8 * 60 * 60 * 1000),
      maxCapacity: 200,
      learningHours: 4,
      rating: 4.9,
      isFeatured: true,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'AI & Machine Learning Bootcamp',
      description: 'Hands-on deep learning workshop covering neural networks, transformers, and deployment.',
      venue: 'Innovation Hub 302',
      category: 'Workshop',
      level: 'Intermediate',
      tags: ['AI', 'Python', 'Deep Learning'],
      date: new Date(now + 15 * dayMs),
      timeDisplay: '9:30 AM - 5:30 PM',
      registrationDeadline: new Date(now + 13 * dayMs),
      maxCapacity: 60,
      learningHours: 8,
      rating: 4.9,
      isFeatured: true,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'Campus Hackathon: Build for Impact',
      description: '24-hour inter-departmental coding sprint solving sustainability and campus challenges.',
      venue: 'Central Library Hall',
      category: 'Technology',
      level: 'All Levels',
      tags: ['Hackathon', 'Full-Stack', 'Teamwork'],
      date: new Date(now + 20 * dayMs),
      timeDisplay: '9:00 AM - 9:00 AM',
      registrationDeadline: new Date(now + 18 * dayMs),
      maxCapacity: 120,
      learningHours: 12,
      rating: 4.7,
      isFeatured: false,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'Career Fair & Resume Clinic',
      description: 'Meet top engineering recruiters and get 1-on-1 portfolio reviews from alumni.',
      venue: 'Placement Center',
      category: 'Career',
      level: 'All Levels',
      tags: ['Careers', 'Internships', 'Networking'],
      date: new Date(now + 25 * dayMs),
      timeDisplay: '11:00 AM - 3:00 PM',
      registrationDeadline: new Date(now + 23 * dayMs),
      maxCapacity: 150,
      learningHours: 3,
      rating: 4.6,
      isFeatured: false,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'Cloud Native & Docker Seminar',
      description: 'Practical introduction to containers, microservices, and CI/CD pipelines.',
      venue: 'Seminar Hall B',
      category: 'Technology',
      level: 'Beginner',
      tags: ['Docker', 'DevOps', 'Cloud'],
      date: new Date(now - 10 * dayMs),
      timeDisplay: '2:00 PM - 6:00 PM',
      registrationDeadline: new Date(now - 12 * dayMs),
      maxCapacity: 80,
      learningHours: 6,
      rating: 4.8,
      isFeatured: false,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
    {
      title: 'UI/UX Design Systems Sprint',
      description: 'Craft accessible component libraries and interactive prototypes in Figma.',
      venue: 'Design Studio 101',
      category: 'Workshop',
      level: 'All Levels',
      tags: ['Design', 'Figma', 'Accessibility'],
      date: new Date(now - 20 * dayMs),
      timeDisplay: '10:00 AM - 3:00 PM',
      registrationDeadline: new Date(now - 22 * dayMs),
      maxCapacity: 40,
      learningHours: 5,
      rating: 4.7,
      isFeatured: false,
      organizerName: eventOwner.name,
      createdBy: eventOwner._id,
      status: 'active',
    },
  ]);

  console.log('Sample events added. Existing accounts were kept.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
}).finally(() => mongoose.disconnect());
