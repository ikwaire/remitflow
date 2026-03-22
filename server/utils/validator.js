const { body, validationResult } = require('express-validator');

const validateRegister = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('country').isIn(['Nigeria', 'Benin', 'Niger']).withMessage('Country must be Nigeria, Benin, or Niger'),
];

const validateLogin = [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const validateTransfer = [
  body('recipientEmail').isEmail().withMessage('Valid recipient email required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least 1'),
  body('note').optional().trim(),
];

const validateDeposit = [
  body('amount').isFloat({ min: 1 }).withMessage('Deposit amount must be at least 1'),
];

const validateWithdraw = [
  body('amount').isFloat({ min: 1 }).withMessage('Withdrawal amount must be at least 1'),
];

const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateTransfer,
  validateDeposit,
  validateWithdraw,
  checkValidation,
};
