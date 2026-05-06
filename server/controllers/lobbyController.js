import Lobby from '../models/Lobby.js';
import Question from '../models/Question.js';
import mongoose from 'mongoose';

const generateLobbyId = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const createLobby = async (req, res) => {
  try {
    const { name, password, maxPlayers } = req.body;
    const hostId = req.user._id;

    if (!name) {
      return res.status(400).json({ message: 'Lobby name is required' });
    }

    let lobbyId = generateLobbyId();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await Lobby.findOne({ lobbyId });
      if (!existing) break;
      lobbyId = generateLobbyId();
      attempts++;
    }

    const lobby = await Lobby.create({
      lobbyId,
      name,
      host: hostId,
      password: password || undefined,
      maxPlayers: maxPlayers || 10,
      players: [{
        user: hostId,
        username: req.user.username,
        avatar: req.user.avatar,
        score: 0,
        isReady: true
      }],
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000) // 4 hours from now
    });

    await lobby.populate('host', 'username avatar');
    await lobby.populate('players.user', 'username avatar');

    res.status(201).json(lobby);
  } catch (error) {
    console.error('Create lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getLobbies = async (req, res) => {
  try {
    const lobbies = await Lobby.find({ status: 'waiting' })
      .select('-password -questionOrder')
      .populate('host', 'username avatar')
      .populate('players.user', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(lobbies);
  } catch (error) {
    console.error('Get lobbies error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getLobby = async (req, res) => {
  try {
    const { id } = req.params;
    const lobby = await Lobby.findOne({ lobbyId: id })
      .select('-password')
      .populate('host', 'username avatar')
      .populate('players.user', 'username avatar');

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    res.json(lobby);
  } catch (error) {
    console.error('Get lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const joinLobby = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id }).select('+password');

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.status !== 'waiting') {
      return res.status(400).json({ message: 'Game already started' });
    }

    if (lobby.password && lobby.password !== password) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    const isPlayer = lobby.players.some(p => p.user.toString() === userId.toString());
    if (isPlayer) {
      return res.status(400).json({ message: 'Already in this lobby' });
    }

    if (lobby.players.length >= lobby.maxPlayers) {
      return res.status(400).json({ message: 'Lobby is full' });
    }

    lobby.players.push({
      user: userId,
      username: req.user.username,
      avatar: req.user.avatar,
      score: 0,
      isReady: false
    });

    await lobby.save();
    await lobby.populate('host', 'username avatar');
    await lobby.populate('players.user', 'username avatar');

    res.json(lobby);
  } catch (error) {
    console.error('Join lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const leaveLobby = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    const playerIndex = lobby.players.findIndex(p => p.user.toString() === userId.toString());
    if (playerIndex === -1) {
      return res.status(400).json({ message: 'Not in this lobby' });
    }

    if (lobby.host.toString() === userId.toString()) {
      await Lobby.deleteOne({ lobbyId: id });
      return res.json({ message: 'Lobby deleted' });
    }

    lobby.players.splice(playerIndex, 1);
    await lobby.save();

    res.json({ message: 'Left lobby successfully' });
  } catch (error) {
    console.error('Leave lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteLobby = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can delete lobby' });
    }

    await Question.deleteMany({ lobby: lobby._id });
    await Lobby.deleteOne({ lobbyId: id });

    res.json({ message: 'Lobby deleted' });
  } catch (error) {
    console.error('Delete lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateLobbySettings = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, maxPlayers, password } = req.body;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can update lobby settings' });
    }

    if (lobby.status !== 'waiting') {
      return res.status(400).json({ message: 'Cannot update settings while game is playing' });
    }

    // Check if reducing maxPlayers would kick existing players
    if (maxPlayers && maxPlayers < lobby.players.length) {
      return res.status(400).json({ message: `Cannot reduce max players below current player count (${lobby.players.length})` });
    }

    const updateData = {};
    if (name && name.trim()) updateData.name = name.trim();
    if (maxPlayers && maxPlayers >= 2 && maxPlayers <= 20) updateData.maxPlayers = maxPlayers;
    if (password !== undefined) updateData.password = password || undefined;

    const updatedLobby = await Lobby.findByIdAndUpdate(lobby._id, updateData, { new: true })
      .populate('host', 'username avatar')
      .populate('players.user', 'username avatar');

    res.json(updatedLobby);
  } catch (error) {
    console.error('Update lobby settings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getLobbyQuestions = async (req, res) => {
  try {
    const { id } = req.params;
    
    const lobby = await Lobby.findOne({ lobbyId: id });
    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    const questions = await Question.find({ lobby: lobby._id }).sort({ order: 1 });
    
    const safeQuestions = questions.map(q => ({
      _id: q._id,
      title: q.title,
      mediaType: q.mediaType,
      mediaUrl: q.mediaUrl,
      questionText: q.questionText,
      answers: q.answers,
      timer: q.timer,
      order: q.order,
      isCorrect: undefined
    }));

    res.json(safeQuestions);
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const addQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, mediaType, mediaUrl, questionText, answers, correctAnswer, timer } = req.body;
    const userId = req.user._id;

    // Validate required fields
    if (!questionText || !questionText.trim()) {
      return res.status(400).json({ message: 'Question text is required' });
    }

    if (!answers || !Array.isArray(answers) || answers.length < 2) {
      return res.status(400).json({ message: 'At least 2 answers are required' });
    }

    const validAnswers = answers.map(a => a?.trim()).filter(a => a);
    if (validAnswers.length < 2) {
      return res.status(400).json({ message: 'All answers must have content' });
    }

    if (correctAnswer === undefined || correctAnswer < 0 || correctAnswer >= validAnswers.length) {
      return res.status(400).json({ message: 'Valid correct answer index is required' });
    }

    // Validate mediaUrl if mediaType is set
    if (mediaType && mediaType !== 'none' && (!mediaUrl || !mediaUrl.trim())) {
      return res.status(400).json({ message: 'Media URL is required when media type is selected' });
    }

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can add questions' });
    }

    if (lobby.status !== 'waiting') {
      return res.status(400).json({ message: 'Cannot add questions while game is playing' });
    }

    const questionCount = await Question.countDocuments({ lobby: lobby._id });
    
    const question = await Question.create({
      lobby: lobby._id,
      title: title || '',
      mediaType: mediaType || 'none',
      mediaUrl: mediaUrl || '',
      questionText: questionText.trim(),
      answers: validAnswers,
      correctAnswer,
      timer: timer || 30,
      order: questionCount
    });

    res.status(201).json(question);
  } catch (error) {
    console.error('Add question error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteQuestion = async (req, res) => {
  try {
    const { id, qid } = req.params;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can delete questions' });
    }

    const questionToDelete = await Question.findById(qid);
    if (!questionToDelete) {
      return res.status(404).json({ message: 'Question not found' });
    }

    const deletedOrder = questionToDelete.order;
    await Question.findByIdAndDelete(qid);

    // Recalculate order for remaining questions
    await Question.updateMany(
      { lobby: lobby._id, order: { $gt: deletedOrder } },
      { $inc: { order: -1 } }
    );

    res.json({ message: 'Question deleted' });
  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateQuestion = async (req, res) => {
  try {
    const { id, qid } = req.params;
    const { title, mediaType, mediaUrl, questionText, answers, correctAnswer, timer } = req.body;
    const userId = req.user._id;

    console.log('Update question request:', { id, qid, body: { title, mediaType, mediaUrl, questionText, answers, correctAnswer, timer } });

    // Validate required fields
    if (!questionText || !questionText.trim()) {
      return res.status(400).json({ message: 'Question text is required' });
    }

    if (!answers || !Array.isArray(answers) || answers.length < 2) {
      return res.status(400).json({ message: 'At least 2 answers are required' });
    }

    const validAnswers = answers.map(a => a?.trim()).filter(a => a);
    console.log('Valid answers after filter:', validAnswers, 'correctAnswer:', correctAnswer);
    
    if (validAnswers.length < 2) {
      return res.status(400).json({ message: 'All answers must have content' });
    }

    if (correctAnswer === undefined || correctAnswer < 0 || correctAnswer >= validAnswers.length) {
      return res.status(400).json({ message: `Valid correct answer index is required. Got ${correctAnswer}, but only ${validAnswers.length} answers available` });
    }

    // Validate mediaUrl if mediaType is set
    if (mediaType && mediaType !== 'none' && (!mediaUrl || !mediaUrl.trim())) {
      return res.status(400).json({ message: 'Media URL is required when media type is selected' });
    }

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can update questions' });
    }

    if (lobby.status !== 'waiting') {
      return res.status(400).json({ message: 'Cannot update questions while game is playing' });
    }

    const question = await Question.findOne({ _id: qid, lobby: lobby._id });
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    question.title = title || '';
    question.mediaType = mediaType || 'none';
    question.mediaUrl = mediaUrl || '';
    question.questionText = questionText.trim();
    question.answers = validAnswers;
    question.correctAnswer = correctAnswer;
    question.timer = timer || 30;

    await question.save();

    res.json(question);
  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const startGame = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Ищем по lobbyId, а не по _id
    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    console.log(`Starting game - Lobby host: ${lobby.host}, User ID: ${userId}, Lobby ID: ${lobby.lobbyId}`);
    
    // Приводим к строке для корректного сравнения ObjectId
    if (String(lobby.host) !== String(userId)) {
      console.error(`Host mismatch! Lobby host: ${lobby.host}, User: ${userId}`);
      return res.status(403).json({ message: 'Only host can start the game' });
    }

    const questions = await Question.find({ lobby: lobby._id }).sort({ order: 1 });
    
    if (questions.length < 3) {
      return res.status(400).json({ message: 'At least 3 questions required to start' });
    }

    const shuffledQuestions = [...questions].sort(() => Math.random() - 0.5);
    lobby.questionOrder = shuffledQuestions.map(q => q._id);
    lobby.status = 'playing';
    lobby.currentQuestion = 0;

    // Сброс очков и ответов для всех игроков
    if (lobby.players && Array.isArray(lobby.players)) {
      lobby.players = lobby.players.map(p => {
        const playerObj = p.toObject ? p.toObject() : p;
        playerObj.score = 0;
        playerObj.lastAnswer = undefined;
        return playerObj;
      });
    }

    console.log(`Before save: Lobby ID ${lobby.lobbyId}, Host ${lobby.host}, Players count ${lobby.players?.length}`);

    // Сохраняем лобби
    await lobby.save();
    console.log(`Lobby saved successfully`);

    // Получаем лобби с populated данными для ответа
    const updatedLobby = await Lobby.findById(lobby._id)
      .populate('host', 'username avatar')
      .populate('players.user', 'username avatar');
    
    console.log(`Lobby populated for response`);

    const firstQuestion = shuffledQuestions[0];
    const safeQuestion = {
      _id: firstQuestion._id,
      title: firstQuestion.title,
      mediaType: firstQuestion.mediaType,
      mediaUrl: firstQuestion.mediaUrl,
      questionText: firstQuestion.questionText,
      answers: firstQuestion.answers,
      timer: firstQuestion.timer,
      order: firstQuestion.order
    };

    res.json({ 
      lobby: updatedLobby, 
      question: safeQuestion,
      questionIndex: 0,
      totalQuestions: shuffledQuestions.length
    });
  } catch (error) {
    console.error('Start game error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const nextQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can skip questions' });
    }

    const nextIndex = lobby.currentQuestion + 1;
    
    if (nextIndex >= lobby.questionOrder.length) {
      lobby.status = 'finished';
      await lobby.save();
      await lobby.populate('host', 'username avatar');
      await lobby.populate('players.user', 'username avatar');
      return res.json({ 
        lobby, 
        gameFinished: true,
        leaderboard: lobby.players.sort((a, b) => b.score - a.score)
      });
    }

    lobby.currentQuestion = nextIndex;
    await lobby.save();

    const question = await Question.findById(lobby.questionOrder[nextIndex]);
    const safeQuestion = {
      _id: question._id,
      title: question.title,
      mediaType: question.mediaType,
      mediaUrl: question.mediaUrl,
      questionText: question.questionText,
      answers: question.answers,
      timer: question.timer,
      order: question.order
    };

    res.json({ 
      question: safeQuestion,
      questionIndex: nextIndex,
      totalQuestions: lobby.questionOrder.length
    });
  } catch (error) {
    console.error('Next question error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const submitAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const { answerIndex } = req.body;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    if (lobby.status !== 'playing') {
      return res.status(400).json({ message: 'Game not in progress' });
    }

    const player = lobby.players.find(p => p.user.toString() === userId.toString());
    if (!player) {
      return res.status(400).json({ message: 'Not in this lobby' });
    }

    if (player.lastAnswer && player.lastAnswer.answerIndex !== undefined) {
      return res.status(400).json({ message: 'Already answered this question' });
    }

    const currentQuestion = await Question.findById(lobby.questionOrder[lobby.currentQuestion]);
    const isCorrect = answerIndex === currentQuestion.correctAnswer;
    const answerTime = Date.now();

    // Get previous question start time from game state
    const gameStartTime = lobby.currentQuestionStartTime || answerTime;
    const timeTaken = (answerTime - gameStartTime) / 1000;

    let timeBonus = 0;
    if (isCorrect) {
      const basePoints = 100;
      // Speed bonus: more points for faster answers (max 50 bonus points)
      timeBonus = Math.max(0, Math.floor((currentQuestion.timer - timeTaken) * 2));
      timeBonus = Math.min(timeBonus, 50);
      player.score += basePoints + timeBonus;
    }

    player.lastAnswer = {
      answerIndex,
      isCorrect,
      time: answerTime
    };

    await lobby.save();

    res.json({ 
      isCorrect,
      score: player.score,
      correctAnswer: currentQuestion.correctAnswer,
      timeBonus
    });
  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getLeaderboard = async (req, res) => {
  try {
    const { id } = req.params;

    const lobby = await Lobby.findOne({ lobbyId: id })
      .populate('players.user', 'username avatar');

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    const leaderboard = lobby.players
      .map(p => ({
        username: p.username,
        avatar: p.avatar,
        score: p.score
      }))
      .sort((a, b) => b.score - a.score);

    res.json(leaderboard);
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const closeLobby = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const lobby = await Lobby.findOne({ lobbyId: id });

    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    // Only host can close the lobby
    if (lobby.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Only host can close the lobby' });
    }

    // Delete all questions associated with this lobby
    await Question.deleteMany({ lobby: lobby._id });
    
    // Delete the lobby
    await Lobby.deleteOne({ lobbyId: id });

    res.json({ message: 'Lobby closed successfully' });
  } catch (error) {
    console.error('Close lobby error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};