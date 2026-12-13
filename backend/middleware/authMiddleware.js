const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
exports.protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies && req.cookies.token;
  const h = req.headers.authorization;
  if (!token && h && h.startsWith('Bearer ')) token = h.slice(7);
  if (!token) return res.status(401).json({ success: false, message: 'Not authenticated' });
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { return res.status(401).json({ success: false, message: 'Session expired or invalid' }); }
  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' });
  req.user = user;
  next();
});
