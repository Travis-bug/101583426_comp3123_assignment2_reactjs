const { body, param, query } = require('express-validator');

const createEmployeeValidation = [
  body('first_name')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must be between 1 and 50 characters'),

  body('last_name')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must be between 1 and 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .normalizeEmail(),

  body('position')
    .trim()
    .notEmpty()
    .withMessage('Position is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Position must be between 2 and 100 characters'),

  body('salary')
    .notEmpty()
    .withMessage('Salary is required')
    .isFloat({ min: 0, max: 100000000 })
    .withMessage('Salary must be a valid non-negative number')
    .toFloat(),

  body('date_of_joining')
    .notEmpty()
    .withMessage('Date of joining is required')
    .isISO8601()
    .withMessage('Date of joining must be a valid date (YYYY-MM-DD)')
    .toDate(),

  body('department')
    .trim()
    .notEmpty()
    .withMessage('Department is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Department must be between 2 and 100 characters'),
];

const employeeIdParamValidation = [
  param('eid')
    .isMongoId()
    .withMessage('Invalid employee ID format'),
];

const employeeIdQueryValidation = [
  query('eid')
    .notEmpty()
    .withMessage('Employee ID (eid) query parameter is required')
    .isMongoId()
    .withMessage('Invalid employee ID format'),
];

const updateEmployeeValidation = [
  ...employeeIdParamValidation,

  body('first_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('First name cannot be empty')
    .isLength({ min: 1, max: 50 })
    .withMessage('First name must be between 1 and 50 characters'),

  body('last_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Last name cannot be empty')
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name must be between 1 and 50 characters'),

  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .normalizeEmail(),

  body('position')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Position cannot be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('Position must be between 2 and 100 characters'),

  body('salary')
    .optional()
    .isFloat({ min: 0, max: 100000000 })
    .withMessage('Salary must be a valid non-negative number')
    .toFloat(),

  body('date_of_joining')
    .optional()
    .isISO8601()
    .withMessage('Date of joining must be a valid date (YYYY-MM-DD)')
    .toDate(),

  body('department')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Department cannot be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('Department must be between 2 and 100 characters'),

  body('remove_picture')
    .optional()
    .isIn(['true', 'false', true, false])
    .withMessage('remove_picture must be a boolean'),
];

const searchEmployeesValidation = [
  query('q')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters'),

  query('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department filter cannot exceed 100 characters'),

  query('position')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Position filter cannot exceed 100 characters'),
];

module.exports = {
  createEmployeeValidation,
  updateEmployeeValidation,
  employeeIdParamValidation,
  employeeIdQueryValidation,
  searchEmployeesValidation,
};
