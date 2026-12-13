const { validationResult } = require('express-validator');
module.exports = (req, res, next) => {
  const r = validationResult(req);
  if (r.isEmpty()) return next();
  res.status(422).json({ success: false, message: r.array()[0].msg, errors: r.array().map((e) => ({ field: e.path, message: e.msg })) });
};
