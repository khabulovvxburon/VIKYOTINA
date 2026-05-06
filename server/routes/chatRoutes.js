import express from 'express';
import { getChatHistory, sendMessage } from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/:id', protect, getChatHistory);
router.post('/:id', protect, sendMessage);

export default router;
