import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Lobby from '../models/Lobby.js';
import Question from '../models/Question.js';
import Message from '../models/Message.js';

const activeGames = new Map();
const bonusEvents = new Map();

export const initializeSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username}`);

    socket.on('join_lobby', async ({ lobbyId }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId })
          .populate('host', 'username avatar')
          .populate('players.user', 'username avatar');

        if (!lobby) {
          socket.emit('error', { message: 'Lobby not found' });
          return;
        }

        const isPlayer = lobby.players.some(p => p.user._id.toString() === socket.user._id.toString());
        if (!isPlayer) {
          console.log(`User ${socket.user.username} tried to join lobby ${lobbyId} but is not a player`);
          socket.emit('error', { message: 'Join lobby via API first' });
          return;
        }

        console.log(`User ${socket.user.username} joining lobby room ${lobbyId}`);
        socket.join(lobbyId);
        console.log(`Socket ${socket.id} joined room ${lobbyId}`);
        
        // Load chat history from database (last 50 messages)
        const chatHistory = await Message.find({ lobby: lobby._id })
          .sort({ timestamp: -1 })
          .limit(50)
          .lean();
        
        if (chatHistory.length > 0) {
          console.log(`Sending ${chatHistory.length} chat messages to ${socket.user.username}`);
          socket.emit('chat_history', chatHistory.reverse());
        }
        
        if (!activeGames.has(lobbyId)) {
          activeGames.set(lobbyId, {
            lobbyId,
            currentQuestion: null,
            timer: null,
            timeLeft: 0,
            timerInterval: null
          });
        }

        socket.to(lobbyId).emit('player_joined', {
          username: socket.user.username,
          avatar: socket.user.avatar,
          players: lobby.players
        });

        socket.emit('lobby_state', lobby);

        // If game is already in progress, send current game state and reset player's lastAnswer for current question
        if (lobby.status === 'playing' && lobby.questionOrder && lobby.questionOrder[lobby.currentQuestion]) {
          const currentQuestion = await Question.findById(lobby.questionOrder[lobby.currentQuestion]);
          if (currentQuestion) {
            const safeQuestion = {
              _id: currentQuestion._id,
              title: currentQuestion.title,
              mediaType: currentQuestion.mediaType,
              mediaUrl: currentQuestion.mediaUrl,
              questionText: currentQuestion.questionText,
              answers: currentQuestion.answers,
              timer: currentQuestion.timer,
              order: currentQuestion.order,
              correctAnswer: currentQuestion.correctAnswer
            };

            const activeBonus = bonusEvents.get(lobbyId);
            
            socket.emit('game_started', {
              question: safeQuestion,
              questionIndex: lobby.currentQuestion,
              totalQuestions: lobby.questionOrder.length,
              bonusEvent: activeBonus
            });

            // Send current timer state
            const game = activeGames.get(lobbyId);
            if (game && game.timeLeft > 0) {
              socket.emit('timer_update', { timeLeft: game.timeLeft });
            }

            // Calculate and send current answered count
            const currentQuestionId = lobby.questionOrder[lobby.currentQuestion];
            const answeredCount = lobby.players.filter(p => 
              p.lastAnswer && p.lastAnswer.questionId && 
              p.lastAnswer.questionId.toString() === currentQuestionId.toString()
            ).length;
            socket.emit('answered_count', {
              answeredCount,
              totalPlayers: lobby.players.length
            });

            // Reset current player's lastAnswer for the current question
            const currentPlayer = lobby.players.find(p => p.user._id.toString() === socket.user._id.toString());
            if (currentPlayer) {
              currentPlayer.lastAnswer = undefined;
              await lobby.save();
            }
          }
        }
      } catch (error) {
        console.error('Join lobby socket error:', error);
        socket.emit('error', { message: 'Failed to join lobby' });
      }
    });

    socket.on('leave_lobby', async ({ lobbyId }) => {
      try {
        socket.leave(lobbyId);
        
        const lobby = await Lobby.findOne({ lobbyId });
        if (lobby) {
          socket.to(lobbyId).emit('player_left', {
            username: socket.user.username,
            players: lobby.players
          });
        }
      } catch (error) {
        console.error('Leave lobby socket error:', error);
      }
    });

    socket.on('chat_message', async ({ lobbyId, message }) => {
      try {
        console.log(`Chat message received from ${socket.user.username} in lobby ${lobbyId}: ${message}`);
        
        const lobby = await Lobby.findOne({ lobbyId });
        if (!lobby) {
          console.log(`Lobby ${lobbyId} not found for chat message`);
          socket.emit('error', { message: 'Lobby not found' });
          return;
        }

        // Check if socket is in the room
        const rooms = Array.from(socket.rooms);
        console.log(`Socket ${socket.id} is in rooms: ${rooms.join(', ')}`);
        
        if (!rooms.includes(lobbyId)) {
          console.log(`Socket ${socket.id} is not in room ${lobbyId}, joining...`);
          socket.join(lobbyId);
        }

        const chatMessage = {
          _id: new mongoose.Types.ObjectId(),
          lobby: lobby._id,
          user: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar,
          message: message.trim(),
          timestamp: Date.now()
        };
        
        // Save to database
        await Message.create({
          lobby: lobby._id,
          user: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar,
          message: message.trim()
        });
        
        // Emit to ALL players in the lobby (including sender)
        console.log(`Broadcasting chat message to room ${lobbyId}`);
        io.to(lobbyId).emit('chat_message', chatMessage);
        console.log(`Chat message sent to room ${lobbyId}`);
      } catch (error) {
        console.error('Chat message error:', error);
      }
    });

    socket.on('set_ready', async ({ lobbyId, isReady }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId });
        
        if (!lobby) {
          socket.emit('error', { message: 'Lobby not found' });
          return;
        }

        const player = lobby.players.find(p => p.user.toString() === socket.user._id.toString());
        if (!player) {
          socket.emit('error', { message: 'Not in this lobby' });
          return;
        }

        player.isReady = isReady;
        await lobby.save();
        await lobby.populate('players.user', 'username avatar');

        io.to(lobbyId).emit('player_ready', {
          players: lobby.players
        });
      } catch (error) {
        console.error('Set ready error:', error);
        socket.emit('error', { message: 'Failed to set ready status' });
      }
    });

    socket.on('kick_player', async ({ lobbyId, playerId }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId });
        
        if (!lobby) {
          socket.emit('error', { message: 'Lobby not found' });
          return;
        }

        if (lobby.host.toString() !== socket.user._id.toString()) {
          socket.emit('error', { message: 'Only host can kick players' });
          return;
        }

        if (playerId === lobby.host.toString()) {
          socket.emit('error', { message: 'Cannot kick yourself' });
          return;
        }

        const playerIndex = lobby.players.findIndex(p => p.user.toString() === playerId);
        if (playerIndex === -1) {
          socket.emit('error', { message: 'Player not found in lobby' });
          return;
        }

        const kickedPlayer = lobby.players[playerIndex];
        lobby.players.splice(playerIndex, 1);
        await lobby.save();

        io.to(lobbyId).emit('player_kicked', {
          username: kickedPlayer.username,
          players: lobby.players
        });

        io.to(playerId).emit('kicked_from_lobby', {
          message: 'You have been kicked from the lobby'
        });
      } catch (error) {
        console.error('Kick player error:', error);
        socket.emit('error', { message: 'Failed to kick player' });
      }
    });

    socket.on('start_game', async ({ lobbyId }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId });
        
        if (!lobby || lobby.host.toString() !== socket.user._id.toString()) {
          socket.emit('error', { message: 'Only host can start game' });
          return;
        }

        const questions = await Question.find({ lobby: lobby._id }).sort({ order: 1 });
        
        if (questions.length < 3) {
          socket.emit('error', { message: 'Need at least 3 questions' });
          return;
        }

        const shuffledQuestions = [...questions].sort(() => Math.random() - 0.5);
        lobby.questionOrder = shuffledQuestions.map(q => q._id);
        lobby.status = 'playing';
        lobby.currentQuestion = 0;

        lobby.players.forEach(p => {
          p.score = 0;
          p.lastAnswer = undefined;
        });

        const firstQuestion = shuffledQuestions[0];
        const safeQuestion = {
          _id: firstQuestion._id,
          title: firstQuestion.title,
          mediaType: firstQuestion.mediaType,
          mediaUrl: firstQuestion.mediaUrl,
          questionText: firstQuestion.questionText,
          answers: firstQuestion.answers,
          timer: firstQuestion.timer,
          order: firstQuestion.order,
          correctAnswer: firstQuestion.correctAnswer
        };

        // Random bonus event system
        const bonusTypes = [
          { type: 'double_points', name: '🔥 DOUBLE POINTS!', duration: 30 },
          { type: 'speed_bonus', name: '⚡ SPEED BONUS!', duration: 45 },
          { type: 'no_penalty', name: '🛡️ SAFE MODE!', duration: 60 }
        ];
        
        // 40% chance to trigger a bonus event
        const triggerBonus = Math.random() < 0.4;
        let activeBonus = null;
        
        if (triggerBonus) {
          const selectedBonus = bonusTypes[Math.floor(Math.random() * bonusTypes.length)];
          activeBonus = {
            type: selectedBonus.type,
            name: selectedBonus.name,
            active: true,
            endTime: Date.now() + selectedBonus.duration * 1000
          };
          bonusEvents.set(lobbyId, activeBonus);
          
          // Auto-deactivate bonus after duration
          setTimeout(() => {
            const bonus = bonusEvents.get(lobbyId);
            if (bonus) {
              bonus.active = false;
              io.to(lobbyId).emit('bonus_ended', { type: bonus.type });
            }
          }, selectedBonus.duration * 1000);
        }

        // Set question start time BEFORE sending event (for accurate time bonus calculation)
        lobby.currentQuestionStartTime = Date.now();
        
        // Reset player answers for new question
        lobby.players.forEach(p => {
          p.lastAnswer = undefined;
        });
        
        // Save once before sending event
        await lobby.save();

        // Send game started event immediately
        io.to(lobbyId).emit('game_started', {
          question: safeQuestion,
          questionIndex: 0,
          totalQuestions: shuffledQuestions.length,
          bonusEvent: activeBonus
        });
        
        // Send initial answered count (0)
        io.to(lobbyId).emit('answered_count', { 
          answeredCount: 0,
          totalPlayers: lobby.players.length
        });
        
        console.log(`Game started event sent to room ${lobbyId} with ${shuffledQuestions.length} questions`);

        const game = activeGames.get(lobbyId);
        if (game) {
          if (game.timerInterval) {
            clearInterval(game.timerInterval);
          }
          game.currentQuestion = firstQuestion._id;
          game.timeLeft = firstQuestion.timer;
          game.questionStartTime = Date.now();
          
          game.timerInterval = setInterval(async () => {
            const currentLobby = await Lobby.findOne({ lobbyId });
            if (!currentLobby || currentLobby.status !== 'playing') {
              clearInterval(game.timerInterval);
              game.timerInterval = null;
              return;
            }

            game.timeLeft--;
            io.to(lobbyId).emit('timer_update', { timeLeft: game.timeLeft });

            if (game.timeLeft <= 0) {
              clearInterval(game.timerInterval);
              game.timerInterval = null;
              io.to(lobbyId).emit('time_up', { 
                correctAnswer: firstQuestion.correctAnswer 
              });

              // Auto-advance after time up
              setTimeout(async () => {
                try {
                  const updatedLobby = await Lobby.findOne({ lobbyId });
                  if (!updatedLobby || updatedLobby.status !== 'playing') return;

                  const nextIndex = updatedLobby.currentQuestion + 1;
                  
                  if (nextIndex >= updatedLobby.questionOrder.length) {
                    updatedLobby.status = 'finished';
                    await updatedLobby.save();

                    const gameRef = activeGames.get(lobbyId);
                    if (gameRef && gameRef.timerInterval) {
                      clearInterval(gameRef.timerInterval);
                      gameRef.timerInterval = null;
                    }

                    const leaderboard = updatedLobby.players
                      .map(p => ({
                        username: p.username,
                        avatar: p.avatar,
                        score: p.score
                      }))
                      .sort((a, b) => b.score - a.score);

                    io.to(lobbyId).emit('game_finished', { leaderboard });
                    activeGames.delete(lobbyId);
                    return;
                  }

                  updatedLobby.currentQuestion = nextIndex;
                  const question = await Question.findById(updatedLobby.questionOrder[nextIndex]);
                  const safeQuestion = {
                    _id: question._id,
                    title: question.title,
                    mediaType: question.mediaType,
                    mediaUrl: question.mediaUrl,
                    questionText: question.questionText,
                    answers: question.answers,
                    timer: question.timer,
                    order: question.order,
                    correctAnswer: question.correctAnswer
                  };

                  updatedLobby.players.forEach(p => {
                    p.lastAnswer = undefined;
                  });
                  updatedLobby.currentQuestionStartTime = Date.now();
                  await updatedLobby.save();

                  io.to(lobbyId).emit('next_question', {
                    question: safeQuestion,
                    questionIndex: nextIndex,
                    totalQuestions: updatedLobby.questionOrder.length
                  });

                  io.to(lobbyId).emit('answered_count', { 
                    answeredCount: 0,
                    totalPlayers: updatedLobby.players.length
                  });

                  const gameRef = activeGames.get(lobbyId);
                  if (gameRef) {
                    if (gameRef.timerInterval) {
                      clearInterval(gameRef.timerInterval);
                    }
                    gameRef.currentQuestion = question._id;
                    gameRef.timeLeft = question.timer;
                    gameRef.questionStartTime = Date.now();
                    
                    gameRef.timerInterval = setInterval(async () => {
                      const currentLobby = await Lobby.findOne({ lobbyId });
                      if (!currentLobby || currentLobby.status !== 'playing') {
                        clearInterval(gameRef.timerInterval);
                        gameRef.timerInterval = null;
                        return;
                      }

                      gameRef.timeLeft--;
                      io.to(lobbyId).emit('timer_update', { timeLeft: gameRef.timeLeft });

                      if (gameRef.timeLeft <= 0) {
                        clearInterval(gameRef.timerInterval);
                        gameRef.timerInterval = null;
                        io.to(lobbyId).emit('time_up', { 
                          correctAnswer: question.correctAnswer 
                        });
                      }
                    }, 1000);
                  }
                } catch (err) {
                  console.error('Auto-advance after time up error:', err);
                }
              }, 3000); // 3 seconds delay to show correct answer
            }
          }, 1000);
        }
      } catch (error) {
        console.error('Start game socket error:', error);
        socket.emit('error', { message: 'Failed to start game' });
      }
    });

    socket.on('submit_answer', async ({ lobbyId, answerIndex }) => {
      try {
        console.log(`[${socket.user.username}] submit_answer: lobbyId=${lobbyId}, answerIndex=${answerIndex}`);
        
        const lobby = await Lobby.findOne({ lobbyId });
        
        if (!lobby || lobby.status !== 'playing') {
          console.log(`[${socket.user.username}] Game not in progress. lobby=${lobby}, status=${lobby?.status}`);
          socket.emit('error', { message: 'Game not in progress' });
          return;
        }

        const player = lobby.players.find(p => p.user.toString() === socket.user._id.toString());
        if (!player) {
          console.log(`[${socket.user.username}] Player not found in lobby`);
          socket.emit('error', { message: 'Not in this lobby' });
          return;
        }

        console.log(`[${socket.user.username}] Player lastAnswer:`, player.lastAnswer);
        console.log(`[${socket.user.username}] Current question ID:`, lobby.questionOrder?.[lobby.currentQuestion]);

        // Check if player already answered THIS question
        const currentQuestionId = lobby.questionOrder[lobby.currentQuestion];
        if (player.lastAnswer && player.lastAnswer.questionId && 
            player.lastAnswer.questionId.toString() === currentQuestionId.toString()) {
          console.log(`[${socket.user.username}] Already answered this question!`);
          socket.emit('error', { message: 'Already answered' });
          return;
        }

        if (!lobby.questionOrder || !lobby.questionOrder[lobby.currentQuestion]) {
          socket.emit('error', { message: 'No question available' });
          return;
        }

        const currentQuestion = await Question.findById(lobby.questionOrder[lobby.currentQuestion]);
        if (!currentQuestion) {
          socket.emit('error', { message: 'Question not found' });
          return;
        }

        console.log(`[${socket.user.username}] Answer submitted. isCorrect: ${answerIndex === currentQuestion.correctAnswer}`);

        const isCorrect = answerIndex === currentQuestion.correctAnswer;
        let cappedTimeBonus = 0;
        let multiplier = 1;

        if (isCorrect) {
          // Calculate time bonus based on time taken
          const answerTime = Date.now();
          const questionStartTime = lobby.currentQuestionStartTime || answerTime;
          const timeTaken = (answerTime - questionStartTime) / 1000;
          const basePoints = 100;
          const timeBonus = Math.max(0, Math.floor((currentQuestion.timer - timeTaken) * 2));
          cappedTimeBonus = Math.min(timeBonus, 50);
          
          // Check for double points bonus event
          const lobbyBonus = bonusEvents.get(lobbyId);
          if (lobbyBonus && lobbyBonus.active && lobbyBonus.type === 'double_points') {
            multiplier = 2;
            cappedTimeBonus = cappedTimeBonus * multiplier;
          }
          
          player.score += basePoints + cappedTimeBonus;
        }

        player.lastAnswer = {
          answerIndex,
          isCorrect,
          questionId: currentQuestion._id,
          time: Date.now()
        };

        await lobby.save();

        // Count players who have answered the current question
        const answeredPlayersCount = lobby.players.filter(p => 
          p.lastAnswer && p.lastAnswer.questionId && 
          p.lastAnswer.questionId.toString() === currentQuestionId.toString()
        ).length;

        console.log(`[Answered Count] Question ${currentQuestionId.toString()}, Answered: ${answeredPlayersCount}/${lobby.players.length}`);

        const lobbyBonus = bonusEvents.get(lobbyId);
        socket.emit('answer_result', { 
          isCorrect,
          score: player.score,
          correctAnswer: currentQuestion.correctAnswer,
          timeBonus: cappedTimeBonus,
          multiplier: lobbyBonus?.active && lobbyBonus?.type === 'double_points' && isCorrect ? multiplier : 1,
          userAnswerIndex: answerIndex
        });

        // Send answered count to all players
        io.to(lobbyId).emit('answered_count', { 
          answeredCount: answeredPlayersCount,
          totalPlayers: lobby.players.length
        });

        // Auto-advance to next question if all players answered
        if (answeredPlayersCount >= lobby.players.length) {
          console.log(`All players answered, auto-advancing to next question`);
          setTimeout(async () => {
            try {
              const updatedLobby = await Lobby.findOne({ lobbyId });
              if (!updatedLobby || updatedLobby.status !== 'playing') return;

              const nextIndex = updatedLobby.currentQuestion + 1;
              
              if (nextIndex >= updatedLobby.questionOrder.length) {
                updatedLobby.status = 'finished';
                await updatedLobby.save();

                const game = activeGames.get(lobbyId);
                if (game && game.timerInterval) {
                  clearInterval(game.timerInterval);
                  game.timerInterval = null;
                }

                const leaderboard = updatedLobby.players
                  .map(p => ({
                    username: p.username,
                    avatar: p.avatar,
                    score: p.score
                  }))
                  .sort((a, b) => b.score - a.score);

                io.to(lobbyId).emit('game_finished', { leaderboard });
                activeGames.delete(lobbyId);
                return;
              }

              updatedLobby.currentQuestion = nextIndex;
              const question = await Question.findById(updatedLobby.questionOrder[nextIndex]);
              const safeQuestion = {
                _id: question._id,
                title: question.title,
                mediaType: question.mediaType,
                mediaUrl: question.mediaUrl,
                questionText: question.questionText,
                answers: question.answers,
                timer: question.timer,
                order: question.order,
                correctAnswer: question.correctAnswer
              };

              updatedLobby.players.forEach(p => {
                p.lastAnswer = undefined;
              });
              updatedLobby.currentQuestionStartTime = Date.now();
              await updatedLobby.save();

              io.to(lobbyId).emit('next_question', {
                question: safeQuestion,
                questionIndex: nextIndex,
                totalQuestions: updatedLobby.questionOrder.length
              });

              io.to(lobbyId).emit('answered_count', { 
                answeredCount: 0,
                totalPlayers: updatedLobby.players.length
              });

              const game = activeGames.get(lobbyId);
              if (game) {
                if (game.timerInterval) {
                  clearInterval(game.timerInterval);
                }
                game.currentQuestion = question._id;
                game.timeLeft = question.timer;
                game.questionStartTime = Date.now();
                
                game.timerInterval = setInterval(async () => {
                  const currentLobby = await Lobby.findOne({ lobbyId });
                  if (!currentLobby || currentLobby.status !== 'playing') {
                    clearInterval(game.timerInterval);
                    game.timerInterval = null;
                    return;
                  }

                  game.timeLeft--;
                  io.to(lobbyId).emit('timer_update', { timeLeft: game.timeLeft });

                  if (game.timeLeft <= 0) {
                    clearInterval(game.timerInterval);
                    game.timerInterval = null;
                    io.to(lobbyId).emit('time_up', { 
                      correctAnswer: question.correctAnswer 
                    });
                  }
                }, 1000);
              }
            } catch (err) {
              console.error('Auto-advance error:', err);
            }
          }, 2000);
        }

        socket.to(lobbyId).emit('player_answered', {
          username: socket.user.username,
          players: lobby.players
        });
      } catch (error) {
        console.error('Submit answer socket error:', error);
        socket.emit('error', { message: 'Failed to submit answer: ' + error.message });
      }
    });

    socket.on('next_question', async ({ lobbyId }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId });
        
        if (!lobby || lobby.host.toString() !== socket.user._id.toString()) {
          socket.emit('error', { message: 'Only host can skip questions' });
          return;
        }

        const nextIndex = lobby.currentQuestion + 1;
        
        if (nextIndex >= lobby.questionOrder.length) {
          lobby.status = 'finished';
          await lobby.save();

          const game = activeGames.get(lobbyId);
          if (game && game.timerInterval) {
            clearInterval(game.timerInterval);
            game.timerInterval = null;
          }

          const leaderboard = lobby.players
            .map(p => ({
              username: p.username,
              avatar: p.avatar,
              score: p.score
            }))
            .sort((a, b) => b.score - a.score);

          io.to(lobbyId).emit('game_finished', { leaderboard });
          activeGames.delete(lobbyId);
          return;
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
          order: question.order,
          correctAnswer: question.correctAnswer
        };

        // Reset ALL player answers for the new question
        lobby.players.forEach(p => {
          p.lastAnswer = undefined;
        });
        lobby.currentQuestionStartTime = Date.now();
        await lobby.save();

        io.to(lobbyId).emit('next_question', {
          question: safeQuestion,
          questionIndex: nextIndex,
          totalQuestions: lobby.questionOrder.length
        });

        // Send initial answered count (0) for new question
        io.to(lobbyId).emit('answered_count', { 
          answeredCount: 0,
          totalPlayers: lobby.players.length
        });

        const game = activeGames.get(lobbyId);
        if (game) {
          if (game.timerInterval) {
            clearInterval(game.timerInterval);
          }
          game.currentQuestion = question._id;
          game.timeLeft = question.timer;
          game.questionStartTime = Date.now();
          
          game.timerInterval = setInterval(async () => {
            const currentLobby = await Lobby.findOne({ lobbyId });
            if (!currentLobby || currentLobby.status !== 'playing') {
              clearInterval(game.timerInterval);
              game.timerInterval = null;
              return;
            }

            game.timeLeft--;
            io.to(lobbyId).emit('timer_update', { timeLeft: game.timeLeft });

            if (game.timeLeft <= 0) {
              clearInterval(game.timerInterval);
              game.timerInterval = null;
              io.to(lobbyId).emit('time_up', { 
                correctAnswer: question.correctAnswer 
              });

              // Auto-advance after time up
              setTimeout(async () => {
                try {
                  const updatedLobby = await Lobby.findOne({ lobbyId });
                  if (!updatedLobby || updatedLobby.status !== 'playing') return;

                  const nextIndex = updatedLobby.currentQuestion + 1;
                  
                  if (nextIndex >= updatedLobby.questionOrder.length) {
                    updatedLobby.status = 'finished';
                    await updatedLobby.save();

                    const gameRef = activeGames.get(lobbyId);
                    if (gameRef && gameRef.timerInterval) {
                      clearInterval(gameRef.timerInterval);
                      gameRef.timerInterval = null;
                    }

                    const leaderboard = updatedLobby.players
                      .map(p => ({
                        username: p.username,
                        avatar: p.avatar,
                        score: p.score
                      }))
                      .sort((a, b) => b.score - a.score);

                    io.to(lobbyId).emit('game_finished', { leaderboard });
                    activeGames.delete(lobbyId);
                    return;
                  }

                  updatedLobby.currentQuestion = nextIndex;
                  const nextQuestion = await Question.findById(updatedLobby.questionOrder[nextIndex]);
                  const safeQuestion = {
                    _id: nextQuestion._id,
                    title: nextQuestion.title,
                    mediaType: nextQuestion.mediaType,
                    mediaUrl: nextQuestion.mediaUrl,
                    questionText: nextQuestion.questionText,
                    answers: nextQuestion.answers,
                    timer: nextQuestion.timer,
                    order: nextQuestion.order,
                    correctAnswer: nextQuestion.correctAnswer
                  };

                  updatedLobby.players.forEach(p => {
                    p.lastAnswer = undefined;
                  });
                  updatedLobby.currentQuestionStartTime = Date.now();
                  await updatedLobby.save();

                  io.to(lobbyId).emit('next_question', {
                    question: safeQuestion,
                    questionIndex: nextIndex,
                    totalQuestions: updatedLobby.questionOrder.length
                  });

                  io.to(lobbyId).emit('answered_count', { 
                    answeredCount: 0,
                    totalPlayers: updatedLobby.players.length
                  });

                  const gameRef = activeGames.get(lobbyId);
                  if (gameRef) {
                    if (gameRef.timerInterval) {
                      clearInterval(gameRef.timerInterval);
                    }
                    gameRef.currentQuestion = nextQuestion._id;
                    gameRef.timeLeft = nextQuestion.timer;
                    gameRef.questionStartTime = Date.now();
                    
                    gameRef.timerInterval = setInterval(async () => {
                      const currentLobby = await Lobby.findOne({ lobbyId });
                      if (!currentLobby || currentLobby.status !== 'playing') {
                        clearInterval(gameRef.timerInterval);
                        gameRef.timerInterval = null;
                        return;
                      }

                      gameRef.timeLeft--;
                      io.to(lobbyId).emit('timer_update', { timeLeft: gameRef.timeLeft });

                      if (gameRef.timeLeft <= 0) {
                        clearInterval(gameRef.timerInterval);
                        gameRef.timerInterval = null;
                        io.to(lobbyId).emit('time_up', { 
                          correctAnswer: nextQuestion.correctAnswer 
                        });
                      }
                    }, 1000);
                  }
                } catch (err) {
                  console.error('Auto-advance after time up error:', err);
                }
              }, 3000);
            }
          }, 1000);
        }
      } catch (error) {
        console.error('Next question socket error:', error);
        socket.emit('error', { message: 'Failed to load next question' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username}`);
    });

    socket.on('continue_to_lobby', async ({ lobbyId }) => {
      try {
        const lobby = await Lobby.findOne({ lobbyId });
        if (!lobby) {
          console.log(`[continue_to_lobby] Lobby ${lobbyId} not found`);
          socket.emit('error', { message: 'Lobby not found' });
          return;
        }

        // Check if sender is the host
        if (lobby.host.toString() !== socket.user._id.toString()) {
          console.log(`[continue_to_lobby] User ${socket.user.username} is not host`);
          socket.emit('error', { message: 'Only host can continue' });
          return;
        }

        console.log(`[continue_to_lobby] Host ${socket.user.username} starting lobby reset for ${lobbyId}`);

        // Reset lobby state to waiting FIRST
        lobby.status = 'waiting';
        lobby.currentQuestion = -1;
        lobby.questionOrder = [];
        lobby.currentQuestionStartTime = null;
        lobby.players.forEach(p => {
          p.score = 0;
          p.lastAnswer = undefined;
        });
        await lobby.save();
        console.log(`[continue_to_lobby] Lobby state reset in database`);

        // Clear active game
        const game = activeGames.get(lobbyId);
        if (game && game.timerInterval) {
          clearInterval(game.timerInterval);
          game.timerInterval = null;
        }
        activeGames.delete(lobbyId);
        console.log(`[continue_to_lobby] Active game cleared`);

        // Send redirect event to ALL players in the lobby room
        console.log(`[continue_to_lobby] Sending redirect_to_lobby to room ${lobbyId}`);
        io.in(lobbyId).emit('redirect_to_lobby', { lobbyId });
        console.log(`[continue_to_lobby] redirect_to_lobby event sent to room ${lobbyId}`);
        
        // Also send lobby_state update to all players
        const updatedLobby = await Lobby.findOne({ lobbyId })
          .populate('host', 'username avatar')
          .populate('players.user', 'username avatar');
        io.in(lobbyId).emit('lobby_state', updatedLobby);
        console.log(`[continue_to_lobby] lobby_state event sent to room ${lobbyId}`);
        
      } catch (error) {
        console.error('[continue_to_lobby] Error:', error);
        socket.emit('error', { message: 'Failed to reset lobby' });
      }
    });
  });
};
