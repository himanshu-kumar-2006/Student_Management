const mongoose = require('mongoose');

const VALID_STATUSES = ['Active', 'Suspended', 'Graduated', 'Left'];

const DEPARTMENT_MAX_YEARS = {
  BCA: 3,
  BBA: 3,
  MBA: 2,
  MCA: 2,
  BTECH: 4,
};

function getMaxYearForDepartment(department) {
  const normalized = String(department || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  return DEPARTMENT_MAX_YEARS[normalized] || 4;
}

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [32, 'Student ID cannot exceed 32 characters'],
    },
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
    },
    year: {
      type: Number,
      required: [true, 'Academic year is required'],
      min: [1, 'Year must be at least 1'],
      max: [4, 'Year cannot exceed 4'],
    },
    cgp: {
      type: Number,
      required: [true, 'CGP is required'],
      min: [0, 'CGP must be between 0.00 and 10.00'],
      max: [10, 'CGP cannot exceed 10.00'],
    },
    status: {
      type: String,
      enum: {
        values: VALID_STATUSES,
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
      },
      default: 'Active',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
    },
    enrolledDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

studentSchema.pre('validate', function () {
  if (this.year === undefined || this.year === null) return;
  const maxYear = getMaxYearForDepartment(this.department);
  if (!Number.isInteger(this.year) || this.year < 1 || this.year > maxYear) {
    this.invalidate(
      'year',
      `Year for ${this.department || 'this department'} must be between 1 and ${maxYear}`
    );
  }
});

studentSchema.index({ name: 'text', studentId: 'text', email: 'text', department: 'text' });

module.exports = mongoose.model('Student', studentSchema);
module.exports.VALID_STATUSES = VALID_STATUSES;
module.exports.getMaxYearForDepartment = getMaxYearForDepartment;
