const express = require('express');
const userController = require('../controllers/userController');
const { authLimiter } = require('../middleware/rateLimiter');
const validateRequest = require('../middleware/validateRequest');
const { signupValidation, loginValidation } = require('../validators/userValidator');

const router = express.Router();

router.post('/signup', authLimiter, signupValidation, validateRequest, userController.signup);
router.post('/login', authLimiter, loginValidation, validateRequest, userController.login);

module.exports = router;
