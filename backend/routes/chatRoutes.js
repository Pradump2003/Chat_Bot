import express from 'express';
import {
  streamChat,
  getConversations,
  getConversationById,
  deleteConversation,
  updateConversationTitle,
} from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/chat', authenticate, streamChat);
router.get('/conversations', authenticate, getConversations);
router.get('/conversations/:id', authenticate, getConversationById);
router.delete('/conversations/:id', authenticate, deleteConversation);
router.put('/conversations/:id/title', authenticate, updateConversationTitle);

export default router;