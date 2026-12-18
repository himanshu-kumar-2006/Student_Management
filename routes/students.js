const express = require('express');
const mongoose = require('mongoose');
const Student = require('../models/Student');
const { getDBStatus } = require('../config/db');

const router = express.Router();

const ALLOWED_FIELDS = [
  'studentId',
  'name',
  'email',
  'department',
  'year',
  'cgp',
  'status',
  'phone',
  'enrolledDate',
];

const SORT_WHITELIST = new Set([
  'name',
  '-name',
  'studentId',
  '-studentId',
  'department',
  '-department',
  'status',
  '-status',
  'cgp',
  '-cgp',
  'year',
  '-year',
  'createdAt',
  '-createdAt',
]);

function pickStudentPayload(body) {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findStudentFilter(idOrStudentId) {
  if (mongoose.Types.ObjectId.isValid(idOrStudentId)) {
    return { $or: [{ _id: idOrStudentId }, { studentId: idOrStudentId.toUpperCase() }] };
  }
  return { studentId: idOrStudentId.toUpperCase() };
}

function requireDatabase(req, res, next) {
  if (!getDBStatus().connected) {
    return res.status(503).json({
      error: 'MongoDB is not connected. Start MongoDB and try again.',
    });
  }
  next();
}

router.use(requireDatabase);

// GET /api/students - list with search, filters, sorting, and pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      status = '',
      year = '',
      sort = '-createdAt',
      page = '1',
      limit = '50',
    } = req.query;

    const query = {};
    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
      query.$or = [
        { name: regex },
        { studentId: regex },
        { email: regex },
        { department: regex },
      ];
    }

    if (department && department !== 'All') {
      query.department = department;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    if (year && year !== 'All') {
      const parsedYear = Number(year);
      if (!Number.isNaN(parsedYear)) {
        query.year = parsedYear;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const sortBy = SORT_WHITELIST.has(sort) ? sort : '-createdAt';

    const [students, totalFiltered, statsAgg, departments] = await Promise.all([
      Student.find(query)
        .sort(sortBy)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Student.countDocuments(query),
      Student.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: {
              $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
            },
            avgCgp: { $avg: '$cgp' },
          },
        },
      ]),
      Student.distinct('department'),
    ]);

    const summary = statsAgg[0] || { total: 0, active: 0, avgCgp: 0 };

    res.json({
      students,
      pagination: {
        total: totalFiltered,
        page: pageNum,
        limit: limitNum,
        pages: Math.max(1, Math.ceil(totalFiltered / limitNum)),
      },
      stats: {
        total: summary.total,
        active: summary.active,
        avgCgp: summary.avgCgp ? Number(summary.avgCgp.toFixed(2)) : 0,
        departments: departments.sort((a, b) => a.localeCompare(b)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/students/:id - fetch a single student by _id or studentId
router.get('/:id', async (req, res, next) => {
  try {
    const student = await Student.findOne(findStudentFilter(req.params.id)).lean();
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json({ student });
  } catch (err) {
    next(err);
  }
});

// POST /api/students - create a student
router.post('/', async (req, res, next) => {
  try {
    const payload = pickStudentPayload(req.body);
    const student = await Student.create(payload);
    res.status(201).json({ student });
  } catch (err) {
    next(err);
  }
});

// PUT /api/students/:id - update a student (loads doc so cross-field year/department validation runs)
router.put('/:id', async (req, res, next) => {
  try {
    const payload = pickStudentPayload(req.body);
    const student = await Student.findOne(findStudentFilter(req.params.id));

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    Object.assign(student, payload);
    await student.save();

    res.json({ student });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/students/:id - remove a student
router.delete('/:id', async (req, res, next) => {
  try {
    const student = await Student.findOneAndDelete(findStudentFilter(req.params.id));
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json({ deleted: true, student });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
