import express from 'express';
import {
  createLobby,
  getLobbies,
  getLobby,
  joinLobby,
  leaveLobby,
  deleteLobby,
  closeLobby,
  getLobbyQuestions,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  startGame,
  nextQuestion,
  submitAnswer,
  getLeaderboard,
  updateLobbySettings
} from '../controllers/lobbyController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.route('/')
  .get(getLobbies)
  .post(protect, createLobby);

router.get('/:id', protect, getLobby);
router.post('/:id/join', protect, joinLobby);
router.delete('/:id/leave', protect, leaveLobby);
router.delete('/:id', protect, deleteLobby);
router.post('/:id/close', protect, closeLobby);
router.put('/:id/settings', protect, updateLobbySettings);

router.get('/:id/questions', protect, getLobbyQuestions);
router.post('/:id/questions', protect, addQuestion);
router.put('/:id/questions/:qid', protect, updateQuestion);
router.delete('/:id/questions/:qid', protect, deleteQuestion);

router.post('/:id/start', protect, startGame);
router.post('/:id/next', protect, nextQuestion);
router.post('/:id/answer', protect, submitAnswer);
router.get('/:id/leaderboard', protect, getLeaderboard);

export default router;
