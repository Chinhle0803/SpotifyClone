const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

console.log('🔐 auth routes loaded'); // debug: confirm route file loaded

// register endpoint (added)
router.post('/register', authController.register);

router.post('/login', authController.login);
router.get('/me', auth, authController.me);
// Add this line to enable profile update:
router.put('/me', auth, authController.updateMe);

module.exports = router;