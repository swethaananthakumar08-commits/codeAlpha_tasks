const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;
const INDIAN_PHONE_REGEX = /^(?:\+91|0)?[6-9]\d{9}$/;

function validateRegister(req, res, next) {
  const { fullName, email, password } = req.body;
  const errors = [];

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
    errors.push('Full name must be at least 2 characters long.');
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required.');
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors, message: errors[0] });
  }

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required.');
  }

  if (!password || typeof password !== 'string') {
    errors.push('Password is required.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors, message: errors[0] });
  }

  next();
}

function validateOrder(req, res, next) {
  const { items, shippingAddress, city, state, zipCode, phoneNumber, pinCode } = req.body;
  const errors = [];

  if (!Array.isArray(items) || items.length === 0) {
    errors.push('Order must contain at least one product.');
  } else {
    for (const item of items) {
      if (!item.id || typeof item.quantity !== 'number' || item.quantity < 1) {
        errors.push('Each order item must specify a valid product id and quantity >= 1.');
        break;
      }
    }
  }

  const effectivePin = (pinCode || zipCode || '').toString().trim();
  if (!effectivePin || !INDIAN_PIN_REGEX.test(effectivePin)) {
    errors.push('Please enter a valid 6-digit Indian PIN code (e.g., 400001, 560001).');
  }

  const effectivePhone = (phoneNumber || '').toString().trim();
  if (effectivePhone && !INDIAN_PHONE_REGEX.test(effectivePhone.replace(/[\s-]/g, ''))) {
    errors.push('Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).');
  }

  if (!shippingAddress || typeof shippingAddress !== 'string' || shippingAddress.trim().length < 3) {
    errors.push('Shipping street/house address is required.');
  }

  if (!city || typeof city !== 'string' || city.trim().length < 2) {
    errors.push('City is required.');
  }

  if (!state || typeof state !== 'string' || state.trim().length < 2) {
    errors.push('State is required.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors, message: errors[0] });
  }

  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateOrder
};
