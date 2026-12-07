const logger = require('../config/logger');
const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const { deleteUploadedFile } = require('../utils/fileHelper');
const { escapeRegex } = require('../utils/regex');

const EMPLOYEE_MUTABLE_FIELDS = [
  'first_name',
  'last_name',
  'email',
  'position',
  'salary',
  'date_of_joining',
  'department',
];

function pickEmployeeFields(data) {
  const result = {};
  for (const field of EMPLOYEE_MUTABLE_FIELDS) {
    if (data[field] !== undefined) {
      result[field] = data[field];
    }
  }
  return result;
}

function buildEmployeeFilter(userId, { q, department, position } = {}) {
  const filter = { user: userId };

  if (department) {
    filter.department = { $regex: escapeRegex(department), $options: 'i' };
  }
  if (position) {
    filter.position = { $regex: escapeRegex(position), $options: 'i' };
  }
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [
      { first_name: pattern },
      { last_name: pattern },
      { email: pattern },
      { department: pattern },
      { position: pattern },
    ];
  }

  return filter;
}

async function getOwnedEmployeeOrFail(eid, userId) {
  const employee = await Employee.findById(eid);

  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  if (employee.user.toString() !== userId) {
    logger.warn('Authorization failure: cross-user employee access blocked', {
      requesterUserId: userId,
      ownerUserId: employee.user.toString(),
      employeeId: eid,
    });
    throw new AppError('Forbidden: you do not have permission to access this employee.', 403);
  }

  return employee;
}

async function listEmployees(userId, filters = {}) {
  const queryFilter = buildEmployeeFilter(userId, filters);
  return Employee.find(queryFilter).sort({ created_at: -1 });
}

async function createEmployee(userId, data, file) {
  const payload = pickEmployeeFields(data);
  payload.user = userId;

  if (file) {
    payload.profile_picture = `/uploads/${file.filename}`;
  }

  const employee = await Employee.create(payload);

  logger.info('Employee created', {
    employeeId: employee._id.toString(),
    userId,
  });

  return employee;
}

async function getEmployeeById(eid, userId) {
  return getOwnedEmployeeOrFail(eid, userId);
}

async function updateEmployee(eid, userId, data, file) {
  const employee = await getOwnedEmployeeOrFail(eid, userId);
  const updates = pickEmployeeFields(data);
  const previousPicture = employee.profile_picture;

  Object.assign(employee, updates);

  const shouldRemovePicture =
    data.remove_picture === true || data.remove_picture === 'true';

  if (file) {
    employee.profile_picture = `/uploads/${file.filename}`;
  } else if (shouldRemovePicture) {
    employee.profile_picture = null;
  }

  await employee.save();

  // Remove the previous file only after the database update succeeds.
  if (previousPicture && (file || shouldRemovePicture)) {
    await deleteUploadedFile(previousPicture);
  }

  logger.info('Employee updated', {
    employeeId: employee._id.toString(),
    userId,
  });

  return employee;
}

async function deleteEmployee(eid, userId) {
  const employee = await getOwnedEmployeeOrFail(eid, userId);
  const pictureToDelete = employee.profile_picture;

  await employee.deleteOne();

  if (pictureToDelete) {
    await deleteUploadedFile(pictureToDelete);
  }

  logger.info('Employee deleted', {
    employeeId: eid,
    userId,
  });
}

module.exports = {
  listEmployees,
  createEmployee,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};
