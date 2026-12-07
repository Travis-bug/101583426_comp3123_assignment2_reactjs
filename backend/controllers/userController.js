const userService = require('../services/userService');

async function signup(req, res, next) {
  try {
    const user = await userService.registerUser(req.body);
    return res.status(201).json({
      message: 'User created successfully.',
      user_id: user._id,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { token, user } = await userService.authenticateUser(req.body);
    return res.status(200).json({
      message: 'Login successful.',
      jwt_token: token,
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
};
