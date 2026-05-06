import express from 'express';
import { register, login, getMe, updateAvatar, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/avatar', protect, updateAvatar);
router.put('/profile', protect, updateProfile);

export default router;
