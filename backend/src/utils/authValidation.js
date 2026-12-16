const { AppError } = require('./AppError');

function requiredText(value, field, maxLength = 150) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${field} is required`, 400, 'VALIDATION_ERROR');
  }

  const text = value.trim();
  if (text.length > maxLength) {
    throw new AppError(`${field} cannot exceed ${maxLength} characters`, 400, 'VALIDATION_ERROR');
  }
  return text;
}

function normalizeEmail(value) {
  const email = requiredText(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Enter a valid email address', 400, 'VALIDATION_ERROR');
  }
  return email;
}

function validatePassword(password) {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new AppError(
      'Password must be 8-128 characters and include an uppercase letter, a lowercase letter, a number, and a symbol',
      400,
      'WEAK_PASSWORD'
    );
  }
}

function validateStudentFields(body) {
  const semesterText = requiredText(String(body.semester ?? ''), 'Semester', 2);
  const semester = Number(semesterText);
  if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
    throw new AppError('Semester must be a whole number from 1 to 12', 400, 'VALIDATION_ERROR');
  }

  return {
    collegeName: requiredText(body.collegeName, 'College name'),
    department: requiredText(body.department, 'Department'),
    course: requiredText(body.course, 'Course', 100),
    semester,
    rollNumber: requiredText(body.rollNumber, 'Enrollment/Roll number', 50),
  };
}

module.exports = {
  requiredText,
  normalizeEmail,
  validatePassword,
  validateStudentFields,
};
