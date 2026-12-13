const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const cookieOpts = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
  maxAge: 7 * 24 * 3600 * 1000,
});
const sendToken = (res, user, status = 200) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.cookie('token', token, cookieOpts()).status(status).json({ success: true, user });
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (await User.exists({ email })) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 12), role: 'customer' });
  sendToken(res, user, 201);
});
exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash)))
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  sendToken(res, user);
});
exports.logout = (req, res) => {
  res.clearCookie('token', { ...cookieOpts(), maxAge: undefined }).json({ success: true, message: 'Logged out' });
};
exports.me = (req, res) => res.json({ success: true, user: req.user });
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json({ success: true, user: req.user });
});
exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const out = { success: true, message: 'If that email exists, a reset link has been sent.' };
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    user.resetTokenExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    // No email provider in v1: the link is only exposed outside production (console + response) for testing.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[dev] password reset link: ${process.env.CLIENT_URL}/reset-password/${token}`);
      out.devResetToken = token;
    }
  }
  res.json(out);
});
exports.resetPassword = asyncHandler(async (req, res) => {
  const hash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: Date.now() } });
  if (!user) return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired' });
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.resetTokenHash = undefined; user.resetTokenExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password updated. You can log in now.' });
});
