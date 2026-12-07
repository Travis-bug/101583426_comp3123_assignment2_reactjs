const express = require('express');
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');
const { uploadProfilePicture } = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateRequest');
const {
  createEmployeeValidation,
  updateEmployeeValidation,
  employeeIdParamValidation,
  employeeIdQueryValidation,
  searchEmployeesValidation,
} = require('../validators/employeeValidator');

const router = express.Router();

router.use(apiLimiter, authMiddleware);

// Dedicated search route must be defined BEFORE '/employees/:eid'
router.get(
  '/employees/search',
  searchEmployeesValidation,
  validateRequest,
  employeeController.searchEmployees
);

router.get(
  '/employees',
  searchEmployeesValidation,
  validateRequest,
  employeeController.getEmployees
);

router.post(
  '/employees',
  uploadProfilePicture.single('profile_picture'),
  createEmployeeValidation,
  validateRequest,
  employeeController.createEmployee
);

router.get(
  '/employees/:eid',
  employeeIdParamValidation,
  validateRequest,
  employeeController.getEmployeeById
);

router.put(
  '/employees/:eid',
  uploadProfilePicture.single('profile_picture'),
  updateEmployeeValidation,
  validateRequest,
  employeeController.updateEmployee
);

router.delete(
  '/employees',
  employeeIdQueryValidation,
  validateRequest,
  employeeController.deleteEmployee
);

module.exports = router;
