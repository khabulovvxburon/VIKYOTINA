import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import ReactConfetti from 'react-confetti';
import QuestionCard from '../components/QuestionCard';
import Timer from '../components/Timer';
import Leaderboard from '../components/Leaderboard';
import BlockButton from '../components/BlockButton';
import ScorePopup from '../components/ScorePopup';

const Quiz = () => {
  const { lobbyId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { play } = useSound();
  const navigate = useNavigate();
  const windowSize = useRef({ width: window.innerWidth, height: window.innerHeight });

  const [lobby, setLobby] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gameFinished, setGameFinished] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showScorePopup, setShowScorePopup] = useState(false);
  const [lastScore, setLastScore] = useState(0);
  const [lastMultiplier, setLastMultiplier] = useState(1);
  const [bonusEvent, setBonusEvent] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const prevScoreRef = useRef(score);

  useEffect(() => {
    const handleResize = () => {
      windowSize.current = { width: window.innerWidth, height: window.innerHeight };
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }

    const newSocket = io('http://localhost:5000', {
      auth: { token: localStorage.getItem('token') },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Quiz socket connected, joining lobby:', lobbyId);
      newSocket.emit('join_lobby', { lobbyId });
    });

    newSocket.on('game_started', ({ question, questionIndex: idx, totalQuestions: total, bonusEvent }) => {
      console.log('Quiz: game_started received', { question, idx, total, bonusEvent });
      setCurrentQuestion(question);
      setQuestionIndex(idx);
      setTotalQuestions(total);
      setTimeLeft(question.timer);
      setShowAnswer(false);
      setSelectedAnswer(null);
      setLoading(false);
      setShowConfetti(false);
      setBonusEvent(bonusEvent);
      setGameStarted(true);
      resetAnsweredCount();
      play('start');
    });

    // Handle lobby_state to check if game already started
    newSocket.on('lobby_state', (lobbyData) => {
      console.log('Quiz: lobby_state received', lobbyData);
      if (lobbyData.status === 'playing' && lobbyData.currentQuestion !== undefined) {
        // Game is already in progress, fetch current state
        console.log('Game already in progress, fetching state...');
        // The server should send game_started event with current question
      }
    });

    newSocket.on('next_question', ({ question, questionIndex: idx, totalQuestions: total }) => {
      setCurrentQuestion(question);
      setQuestionIndex(idx);
      setTotalQuestions(total);
      setTimeLeft(question.timer);
      setShowAnswer(false);
      setSelectedAnswer(null);
      setShowConfetti(false);
      resetAnsweredCount();
    });

    newSocket.on('timer_update', ({ timeLeft }) => {
      setTimeLeft(timeLeft);
      // Play timer sound from the start of the question
      if (timeLeft < currentQuestion?.timer) {
        if (timeLeft <= 3) {
          play('timer_urgent');
        } else {
          play('timer');
        }
      }
    });

    newSocket.on('time_up', ({ correctAnswer }) => {
      setShowAnswer(true);
      play('time_up');
      play('wrong');
    });

    newSocket.on('answer_result', ({ isCorrect, score: newScore, correctAnswer, timeBonus, multiplier, userAnswerIndex }) => {
      const scoreDiff = newScore - prevScoreRef.current;
      prevScoreRef.current = newScore;
      
      setScore(newScore);
      setShowAnswer(true);
      // Use the user's actual answer index, not the correct answer
      setSelectedAnswer(userAnswerIndex !== undefined ? userAnswerIndex : correctAnswer);
      
      if (isCorrect) {
        play('correct');
        setShowConfetti(true);
        setLastScore(scoreDiff);
        setShowScorePopup(true);
        setTimeout(() => {
          setShowConfetti(false);
          setShowScorePopup(false);
        }, 2000);
      } else {
        play('wrong');
      }
      
      // Store multiplier for popup
      if (isCorrect) {
        setLastMultiplier(multiplier || 1);
      }
    });

    newSocket.on('player_answered', ({ players }) => {
      const sorted = [...players].sort((a, b) => b.score - a.score).map(p => ({
        username: p.username,
        avatar: p.avatar,
        score: p.score
      }));
      setLeaderboard(sorted);
    });

    newSocket.on('game_finished', ({ leaderboard }) => {
      setGameFinished(true);
      setLeaderboard(leaderboard);
      play('win');
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
    });

    newSocket.on('bonus_ended', ({ type }) => {
      setBonusEvent(null);
    });

    newSocket.on('answered_count', ({ answeredCount, totalPlayers }) => {
      setAnsweredCount(answeredCount);
      setTotalPlayers(totalPlayers);
    });

    newSocket.on('redirect_to_lobby', ({ lobbyId }) => {
      console.log('[Quiz] Received redirect_to_lobby, navigating to:', `/lobby/${lobbyId}`);
      navigate(`/lobby/${lobbyId}`);
    });

    newSocket.on('lobby_reset', ({ message }) => {
      console.log('[Quiz] Received lobby_reset:', message);
    });

    newSocket.on('error', ({ message }) => {
      setError(message);
    });

    setSocket(newSocket);

    fetchGameData();

    return () => {
      newSocket.emit('leave_lobby', { lobbyId });
      newSocket.close();
    };
  }, [lobbyId, user, authLoading, navigate, play]);

  const fetchGameData = async () => {
    try {
      const [lobbyRes, leaderboardRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/lobbies/${lobbyId}`),
        axios.get(`${API_BASE_URL}/api/lobbies/${lobbyId}/leaderboard`).catch(() => ({ data: [] }))
      ]);
      setLobby(lobbyRes.data);
      setLeaderboard(leaderboardRes.data);
      // Initialize total players count
      setTotalPlayers(lobbyRes.data.players?.length || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load game');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (index) => {
    if (showAnswer || !socket) return;

    setSelectedAnswer(index);
    socket.emit('submit_answer', { lobbyId, answerIndex: index });
  };

  const handleNextQuestion = () => {
    if (socket) {
      socket.emit('next_question', { lobbyId });
    }
  };

  const handleLeave = () => {
    navigate('/dashboard');
  };

  const handleCloseQuiz = () => {
    if (socket) {
      socket.emit('leave_lobby', { lobbyId });
    }
    navigate('/dashboard');
  };

  const handleContinueToLobby = () => {
    if (socket && isHost) {
      // Send continue event - server will handle the reset
      socket.emit('continue_to_lobby', { lobbyId });
      console.log('[Quiz] Host sent continue_to_lobby event');
      // Navigate directly without leaving the room first
      // Server will send redirect_to_lobby to all players
      navigate(`/lobby/${lobbyId}`);
    }
  };

  const handleDeleteLobby = async () => {
    try {
      if (socket) {
        socket.emit('leave_lobby', { lobbyId });
      }
      await axios.delete(`${API_BASE_URL}/api/lobbies/${lobbyId}`);
      navigate('/dashboard');
    } catch (err) {
      console.error('Failed to delete lobby:', err);
    }
  };

  const resetAnsweredCount = () => {
    setAnsweredCount(0);
  };

  const isHost = lobby?.host?._id === user?._id || lobby?.host === user?._id;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-minecraft-gold animate-pulse" style={{ boxShadow: '4px 4px 0 #000' }} />
          <p className="font-pixel text-xs text-gray-400">LOADING GAME...</p>
        </div>
      </div>
    );
  }

  if (gameFinished) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="card-minecraft p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-minecraft-gold border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '6px 6px 0 #000' }}>
              <span className="text-4xl">🏆</span>
            </div>
            <h1 className="font-pixel text-xl text-minecraft-gold mb-6">GAME OVER!</h1>
            
            <div className="mb-6">
              <p className="font-pixel text-xs text-gray-400 mb-2">YOUR SCORE</p>
              <p className="font-pixel text-3xl text-minecraft-diamond">{score}</p>
            </div>

            <div className="mb-6">
              <h2 className="font-pixel text-sm text-white mb-4">FINAL STANDINGS</h2>
              <Leaderboard players={leaderboard} currentUserId={user?._id} />
            </div>

            <BlockButton 
              onClick={handleContinueToLobby} 
              variant={isHost ? "gold" : "gray"} 
              className="w-full mb-3"
              disabled={!isHost}
            >
              {isHost ? "CONTINUE" : "WAITING FOR HOST..."}
            </BlockButton>
            {isHost && (
              <BlockButton onClick={handleDeleteLobby} variant="red" className="w-full">
                DELETE LOBBY
              </BlockButton>
            )}
            {!isHost && (
              <BlockButton onClick={handleLeave} variant="green" className="w-full">
                BACK TO DASHBOARD
              </BlockButton>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg relative">
      {showConfetti && (
        <ReactConfetti
          width={windowSize.current.width}
          height={windowSize.current.height}
          recycle={false}
          numberOfPieces={200}
          gravity={0.3}
        />
      )}
      
      <ScorePopup 
        score={lastScore} 
        isVisible={showScorePopup} 
        onClose={() => setShowScorePopup(false)}
        multiplier={lastMultiplier}
      />
      
      {/* Header */}
      <header className="p-3 border-b-4 border-minecraft-wood bg-dark-card relative z-10">
        {bonusEvent && (
          <div className="absolute top-full left-0 right-0 bg-minecraft-gold text-black py-2 px-4 border-b-4 border-gray-700 animate-pulse-glow">
            <div className="container mx-auto text-center">
              <span className="font-pixel text-xs">{bonusEvent.name} ⏱️ {(bonusEvent.endTime - Date.now()) / 1000 | 0}s</span>
            </div>
          </div>
        )}
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="font-pixel text-xs text-white">{lobby?.name}</span>
            <span className="font-pixel text-[10px] text-gray-500">
              Q{questionIndex + 1}/{totalQuestions}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-pixel text-xs text-gray-400">SCORE:</span>
            <span className="font-pixel text-sm text-minecraft-diamond">{score}</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-minecraft-redstone/20 border-2 border-minecraft-redstone">
            <p className="font-pixel text-xs text-minecraft-redstone text-center">{error}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Game Area */}
          <div className="lg:col-span-3 space-y-4">
            {currentQuestion && (
              <>
                <Timer timeLeft={timeLeft} maxTime={currentQuestion.timer} />
                <QuestionCard
                  question={currentQuestion}
                  showAnswer={showAnswer}
                  selectedAnswer={selectedAnswer}
                  onSelectAnswer={handleSelectAnswer}
                  disabled={showAnswer}
                  answeredCount={answeredCount}
                  totalPlayers={totalPlayers}
                />
              </>
            )}

            <BlockButton onClick={handleCloseQuiz} variant="red" className="w-full">
              CLOSE QUIZ
            </BlockButton>
          </div>

          {/* Leaderboard Sidebar */}
          <div>
            {gameStarted ? (
              <Leaderboard players={leaderboard} currentUserId={user?._id} />
            ) : (
              <div className="card-minecraft p-6 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-gold border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
                  <span className="text-2xl">⏳</span>
                </div>
                <p className="font-pixel text-xs text-gray-400">WAITING FOR HOST TO START...</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Quiz;
