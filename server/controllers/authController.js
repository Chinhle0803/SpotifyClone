const User = require('../models/user');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'please_change_this_secret';

exports.login = async (req, res) => {
  try {
    // accept email OR username OR identifier from client
    const identifier = req.body.email || req.body.username || req.body.identifier;
    const password = req.body.password;
    console.log('Auth login attempt for identifier:', identifier);

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email/username và password bắt buộc' });
    }

    // try match by email (lowercased) or username
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier }
      ]
    });

    if (!user) return res.status(401).json({ message: 'Thông tin đăng nhập không đúng' });

    // direct plain-text comparison (no bcrypt)
    if (password !== user.password) {
      return res.status(401).json({ message: 'Thông tin đăng nhập không đúng' });
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });
  } catch (err) {
    console.error('Auth login error', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email và password bắt buộc' });
    }

    // normalize
    const normalizedEmail = String(email).toLowerCase().trim();
    const username = (name || normalizedEmail.split('@')[0]).trim();

    // check existing by email or username
    const exists = await User.findOne({
      $or: [{ email: normalizedEmail }, { username }],
    });
    if (exists) {
      return res.status(400).json({ message: 'Người dùng đã tồn tại' });
    }

    // create (plain password per project note)
    const user = new User({
      username,
      email: normalizedEmail,
      password,
    });
    await user.save();

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (err) {
    console.error('Auth register error', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error('Auth me error', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.updateMe = async (req, res) => {
  try {
    // req.userId should be set by auth middleware
    const userId = req.userId || req.user?._id || req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { name, avatarUrl } = req.body || {};
    const updates = {};

    if (typeof name === 'string' && name.trim().length > 0) {
      // keep both 'name' and 'username' for compatibility
      updates.username = name.trim();
      updates.name = name.trim();
    }
    if (typeof avatarUrl === 'string') {
      updates.avatarUrl = avatarUrl.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const updated = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true }).select('-password').lean();
    if (!updated) return res.status(404).json({ message: 'User not found' });

    return res.json(updated);
  } catch (err) {
    console.error('Auth updateMe error', err);
    return res.status(500).json({ message: 'Server error' });
  }
};