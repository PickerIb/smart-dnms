const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const message = errors.array()[0].msg;
  if (req.path.indexOf('/api/') === 0) {
    return res.status(422).json({ error: message });
  }
  res.status(422).render('auth/form-error', { message });
}

module.exports = validate;
