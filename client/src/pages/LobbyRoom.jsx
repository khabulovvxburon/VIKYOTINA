import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import BlockButton from '../components/BlockButton';
import Chat from '../components/Chat';

const LobbyRoom = () => {
  const { lobbyId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { socket, connected } = useSocket();
  const navigate = useNavigate();
  
  const [lobby, setLobby] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  
  // Question form
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [newQuestion, setNewQuestion] = useState({
    title: '',
    mediaType: 'none',
    mediaUrl: '',
    questionText: '',
    answers: ['', '', '', ''],
    correctAnswer: 0,
    timer: 30
  });
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }

    let cleanup;
    fetchLobbyData().then(cleanupFn => {
      cleanup = cleanupFn;
    });

    return () => {
      if (cleanup) cleanup();
      if (socket) {
        socket.emit('leave_lobby', { lobbyId });
      }
    };
  }, [lobbyId, user, authLoading, navigate, socket]);

  const joinSocketToLobby = () => {
    if (!socket) {
      console.error('Socket is not initialized');
      return () => {};
    }

    const onLobbyState = (lobbyData) => {
      console.log('Received lobby state:', lobbyData);
      setLobby(lobbyData);
    };
    const onPlayerJoined = ({ players }) => setLobby(prev => ({ ...prev, players }));
    const onPlayerLeft = ({ players }) => setLobby(prev => ({ ...prev, players }));
    const onPlayerReady = ({ players }) => setLobby(prev => ({ ...prev, players }));
    const onPlayerKicked = ({ username, players }) => {
      setLobby(prev => ({ ...prev, players }));
      setError(`${username} was kicked from the lobby`);
    };
    const onKickedFromLobby = ({ message }) => {
      setError(message);
      setTimeout(() => navigate('/dashboard'), 2000);
    };
    const onGameStarted = (data) => {
      console.log('Game started! Navigating to game screen');
      console.log('Game data:', data);
      navigate(`/game/${lobbyId}`);
    };
    const onRedirectToLobby = ({ lobbyId }) => {
      console.log('[LobbyRoom] Received redirect_to_lobby, refreshing lobby state');
      // Refresh lobby state to ensure we have the latest data
      fetchLobbyData();
    };
    const onLobbyReset = ({ message }) => {
      console.log('[LobbyRoom] Received lobby_reset:', message);
      fetchLobbyData();
    };
    const onError = ({ message }) => {
      console.error('Socket error:', message);
      setError(message);
    };
    const onChatMessage = (msg) => {
      console.log('LobbyRoom received chat message:', msg);
    };

    // Register ALL listeners BEFORE connecting
    socket.on('lobby_state', onLobbyState);
    socket.on('player_joined', onPlayerJoined);
    socket.on('player_left', onPlayerLeft);
    socket.on('player_ready', onPlayerReady);
    socket.on('player_kicked', onPlayerKicked);
    socket.on('kicked_from_lobby', onKickedFromLobby);
    socket.on('game_started', onGameStarted);
    socket.on('redirect_to_lobby', onRedirectToLobby);
    socket.on('lobby_reset', onLobbyReset);
    socket.on('error', onError);
    socket.on('chat_message', onChatMessage);

    const handleConnect = () => {
      console.log('Socket connected, joining lobby...');
      socket.emit('join_lobby', { lobbyId });
    };

    // Always wait for connect event, even if already connected
    if (socket.connected) {
      console.log('Socket already connected, joining lobby immediately');
      handleConnect();
    } else {
      console.log('Waiting for socket connection...');
      socket.once('connect', handleConnect);
    }

    setLoading(false);

    return () => {
      socket.off('lobby_state', onLobbyState);
      socket.off('player_joined', onPlayerJoined);
      socket.off('player_left', onPlayerLeft);
      socket.off('player_ready', onPlayerReady);
      socket.off('player_kicked', onPlayerKicked);
      socket.off('kicked_from_lobby', onKickedFromLobby);
      socket.off('game_started', onGameStarted);
      socket.off('redirect_to_lobby', onRedirectToLobby);
      socket.off('lobby_reset', onLobbyReset);
      socket.off('error', onError);
      socket.off('chat_message', onChatMessage);
    };
  };

  const fetchLobbyData = async () => {
    try {
      const [lobbyRes, questionsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/lobbies/${lobbyId}`),
        axios.get(`${API_BASE_URL}/api/lobbies/${lobbyId}/questions}`).catch(() => ({ data: [] }))
      ]);
      setLobby(lobbyRes.data);
      setQuestions(questionsRes.data);
      
      // Only join socket room if user is already a player
      const isPlayer = lobbyRes.data.players?.some(p => 
        (p.user?._id || p.user) === user?._id
      );
      
      if (isPlayer) {
        return joinSocketToLobby();
      } else {
        setError('You are not a member of this lobby. Please join via the dashboard first.');
        setLoading(false);
        return () => {};
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load lobby');
      setLoading(false);
      return () => {};
    }
  };

  const copyLobbyId = () => {
    navigator.clipboard.writeText(lobbyId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setSavingQuestion(true);

    // Validate answers client-side
    const filteredAnswers = newQuestion.answers.map(a => a?.trim()).filter(a => a);
    if (filteredAnswers.length < 2) {
      setError('Please provide at least 2 valid answers');
      setSavingQuestion(false);
      return;
    }

    if (newQuestion.correctAnswer >= filteredAnswers.length) {
      setError('Invalid correct answer selection');
      setSavingQuestion(false);
      return;
    }

    try {
      const questionPayload = {
        title: newQuestion.title,
        mediaType: newQuestion.mediaType,
        mediaUrl: newQuestion.mediaUrl,
        questionText: newQuestion.questionText,
        answers: filteredAnswers,
        correctAnswer: newQuestion.correctAnswer,
        timer: newQuestion.timer
      };

      console.log('Sending question payload:', questionPayload);
      console.log('Editing question ID:', editingQuestionId);

      if (editingQuestionId) {
        // Update existing question
        await axios.put(`${API_BASE_URL}/api/lobbies/${lobbyId}/questions/${editingQuestionId}`, questionPayload);
      } else {
        // Add new question
        await axios.post(`${API_BASE_URL}/api/lobbies/${lobbyId}/questions`, questionPayload);
      }
      const res = await axios.get(`${API_BASE_URL}/api/lobbies/${lobbyId}/questions`);
      setQuestions(res.data);
      setShowQuestionForm(false);
      setEditingQuestionId(null);
      setNewQuestion({
        title: '',
        mediaType: 'none',
        mediaUrl: '',
        questionText: '',
        answers: ['', '', '', ''],
        correctAnswer: 0,
        timer: 30
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (qid) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/lobbies/${lobbyId}/questions/${qid}`);
      setQuestions(questions.filter(q => q._id !== qid));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete question');
    }
  };

  const handleEditQuestion = (question) => {
    setShowQuestionForm(true);
    setEditingQuestionId(question._id);
    setNewQuestion({
      title: question.title || '',
      mediaType: question.mediaType || 'none',
      mediaUrl: question.mediaUrl || '',
      questionText: question.questionText || '',
      answers: question.answers?.length === 4 ? [...question.answers] : ['', '', '', ''],
      correctAnswer: question.correctAnswer || 0,
      timer: question.timer || 30
    });
  };

  const handleStartGame = async () => {
    if (!socket) {
      setError('Socket not connected. Please refresh the page.');
      return;
    }

    console.log('Sending start_game event to socket');
    socket.emit('start_game', { lobbyId });
    
    // Error will be handled via socket 'error' event
  };

  const handleLeave = async () => {
    try {
      await axios.delete(`${API_BASE_URL}/api/lobbies/${lobbyId}/leave`);
      navigate('/dashboard');
    } catch (err) {
      navigate('/dashboard');
    }
  };

  const handleCloseLobby = async () => {
    if (!window.confirm('Are you sure you want to close this lobby? This will delete all questions and end the game for everyone.')) {
      return;
    }
    try {
      await axios.post(`${API_BASE_URL}/api/lobbies/${lobbyId}/close`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to close lobby');
    }
  };

  const handleReady = () => {
    if (socket && connected) {
      const currentReady = lobby?.players?.find(p => 
        p.user?._id === user?._id || p.user === user?._id
      )?.isReady;
      socket.emit('set_ready', { lobbyId, isReady: !currentReady });
    }
  };

  const handleKickPlayer = (playerId) => {
    if (socket && connected && connected && window.confirm('Kick this player from the lobby?')) {
      socket.emit('kick_player', { lobbyId, playerId });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log('[FileUpload] Selected file:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    // Validate file type
    const validImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    const validVideoTypes = ['video/mp4', 'video/webm'];
    
    if (newQuestion.mediaType === 'image' && !validImageTypes.includes(file.type)) {
      setUploadError('Пожалуйста, выберите изображение (JPG, PNG или GIF)');
      return;
    }
    if (newQuestion.mediaType === 'video' && !validVideoTypes.includes(file.type)) {
      setUploadError('Пожалуйста, выберите видео (MP4 или WebM)');
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Файл слишком большой. Максимум 10MB');
      return;
    }

    setUploading(true);
    setUploadError('');

    const formData = new FormData();
    formData.append('media', file);

    console.log('[FileUpload] Sending request to /api/upload');

    try {
      const res = await axios.post(`${API_BASE_URL}/api/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      console.log('[FileUpload] Response received:', res.data);
      setNewQuestion({ ...newQuestion, mediaUrl: res.data.url });
      setUploadError('');
      alert('Файл успешно загружен!');
    } catch (err) {
      console.error('[FileUpload] Error:', err);
      console.error('[FileUpload] Response:', err.response?.data);
      setUploadError(err.response?.data?.message || 'Ошибка загрузки файла: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const isHost = lobby?.host?._id === user?._id || lobby?.host === user?._id;

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <p className="font-pixel text-xs text-gray-400">LOADING...</p>
      </div>
    );
  }

  if (error && !lobby) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="text-center">
          <p className="font-pixel text-sm text-minecraft-redstone mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="btn-minecraft">
            BACK TO DASHBOARD
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg">
      {/* Header */}
      <header className="p-4 border-b-4 border-minecraft-wood bg-dark-card">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-minecraft-wood border-2 border-gray-700 flex items-center justify-center">
              <span className="text-white text-sm">🏠</span>
            </div>
            <span className="font-pixel text-xs text-minecraft-wood">{lobby?.name}</span>
          </div>
          <button onClick={handleLeave} className="font-pixel text-xs text-gray-400 hover:text-white">
            LEAVE
          </button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {error && (
          <div className="mb-4 p-3 bg-minecraft-redstone/20 border-2 border-minecraft-redstone">
            <p className="font-pixel text-xs text-minecraft-redstone text-center">{error}</p>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Lobby Info & Players */}
          <div className="lg:col-span-2 space-y-6">
            {/* Lobby ID */}
            <div className="card-minecraft p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-pixel text-[10px] text-gray-400 mb-1">LOBBY ID</p>
                  <p className="font-pixel text-lg text-minecraft-gold">{lobbyId}</p>
                </div>
                <button onClick={copyLobbyId} className="btn-minecraft">
                  {copied ? 'COPIED!' : 'COPY ID'}
                </button>
              </div>
            </div>

            {/* Players */}
            <div className="card-minecraft p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-pixel text-sm text-white">PLAYERS ({lobby?.players?.length || 0}/{lobby?.maxPlayers})</h2>
                {isHost && <span className="font-pixel text-[10px] text-minecraft-gold">YOU'RE HOST</span>}
              </div>
              <div className="space-y-2">
                {lobby?.players?.map((player, index) => {
                  const playerId = player.user?._id || player.user;
                  const isCurrentUser = playerId === user?._id;
                  return (
                    <div key={index} className="flex items-center justify-between p-2 bg-dark-bg border-2 border-gray-700">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-dark-card border-2 border-gray-600 overflow-hidden">
                          <img 
                            src={player.avatar || player.user?.avatar || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${player.username}`} 
                            alt=""
                            className="w-full h-full"
                          />
                        </div>
                        <div>
                          <p className="font-pixel text-xs text-white">
                            {player.username} {isCurrentUser && '(YOU)'}
                          </p>
                          <p className="font-pixel text-[10px] text-gray-500">
                            {lobby?.host?._id === playerId || lobby?.host === playerId ? 'HOST' : player.isReady ? '✓ READY' : 'WAITING'}
                          </p>
                        </div>
                      </div>
                      {isHost && !isCurrentUser && playerId !== lobby?.host?._id && playerId !== lobby?.host && (
                        <button 
                          onClick={() => handleKickPlayer(playerId)}
                          className="text-minecraft-redstone hover:text-red-400 font-pixel text-xs"
                        >
                          KICK
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ready Button (Non-host) */}
            {!isHost && (
              <div className="card-minecraft p-4">
                <BlockButton 
                  onClick={handleReady} 
                  variant={lobby?.players?.find(p => (p.user?._id || p.user) === user?._id)?.isReady ? 'green' : 'gold'} 
                  className="w-full"
                >
                  {lobby?.players?.find(p => (p.user?._id || p.user) === user?._id)?.isReady ? 'READY!' : 'NOT READY'}
                </BlockButton>
              </div>
            )}

            {/* Questions (Host only) */}
            {isHost && (
              <div className="card-minecraft p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-pixel text-sm text-white">QUESTIONS ({questions.length})</h2>
                  <button 
                    onClick={() => {
                      setShowQuestionForm(!showQuestionForm);
                      if (showQuestionForm) {
                        setEditingQuestionId(null);
                        setNewQuestion({
                          title: '',
                          mediaType: 'none',
                          mediaUrl: '',
                          questionText: '',
                          answers: ['', '', '', ''],
                          correctAnswer: 0,
                          timer: 30
                        });
                      }
                    }}
                    className="btn-minecraft"
                  >
                    {showQuestionForm ? 'CANCEL' : (editingQuestionId ? 'EDIT QUESTION' : 'ADD QUESTION')}
                  </button>
                </div>

                {showQuestionForm && (
                  <form onSubmit={handleAddQuestion} className="mb-4 p-4 bg-dark-bg border-2 border-gray-700">
                    <input
                      type="text"
                      value={newQuestion.title}
                      onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                      placeholder="Question Title (optional)"
                      className="w-full mb-3 px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white"
                    />
                    
                    <select
                      value={newQuestion.mediaType}
                      onChange={(e) => setNewQuestion({ ...newQuestion, mediaType: e.target.value })}
                      className="w-full mb-3 px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white"
                    >
                      <option value="none">No Media</option>
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                    </select>

                    {newQuestion.mediaType !== 'none' && (
                      <div className="mb-3">
                        <label className="font-pixel text-[10px] text-gray-400 mb-2 block">MEDIA URL (ИЛИ ЗАГРУЗИТЕ ФАЙЛ)</label>
                        <input
                          type="url"
                          value={newQuestion.mediaUrl}
                          onChange={(e) => setNewQuestion({ ...newQuestion, mediaUrl: e.target.value })}
                          placeholder="Вставьте ссылку на медиа..."
                          className="w-full mb-2 px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white"
                        />
                        
                        <div className="flex items-center gap-2">
                          <label className="btn-minecraft cursor-pointer flex-1">
                            {uploading ? 'ЗАГРУЗКА...' : 'ЗАГРУЗИТЬ ФАЙЛ'}
                            <input
                              type="file"
                              accept={newQuestion.mediaType === 'image' ? 'image/*' : 'video/*'}
                              onChange={handleFileUpload}
                              disabled={uploading}
                              className="hidden"
                            />
                          </label>
                          {newQuestion.mediaUrl && (
                            <button
                              type="button"
                              onClick={() => setNewQuestion({ ...newQuestion, mediaUrl: '' })}
                              className="btn-minecraft-red"
                            >
                              УДАЛИТЬ
                            </button>
                          )}
                        </div>
                        
                        {uploadError && (
                          <p className="font-pixel text-[10px] text-minecraft-redstone mt-2">{uploadError}</p>
                        )}
                        
                        {newQuestion.mediaUrl && !uploading && (
                          <div className="mt-2 max-h-32 overflow-hidden border-2 border-gray-600">
                            {newQuestion.mediaType === 'image' ? (
                              <img src={newQuestion.mediaUrl} alt="Preview" className="w-full h-auto" />
                            ) : (
                              (() => {
                                let videoUrl = newQuestion.mediaUrl;
                                // Fix Cloudinary video URL for preview
                                if (videoUrl.includes('cloudinary.com') && !videoUrl.includes('/video/')) {
                                  videoUrl = videoUrl.replace('/upload/', '/video/upload/');
                                }
                                console.log('[Preview] Video URL:', videoUrl);
                                return <video src={videoUrl} controls className="w-full h-auto" />;
                              })()
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <textarea
                      value={newQuestion.questionText}
                      onChange={(e) => setNewQuestion({ ...newQuestion, questionText: e.target.value })}
                      placeholder="Question Text *"
                      required
                      className="w-full mb-3 px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white resize-none"
                      rows={2}
                    />

                    <div className="space-y-2 mb-3">
                      {newQuestion.answers.map((answer, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correct"
                            checked={newQuestion.correctAnswer === index}
                            onChange={() => setNewQuestion({ ...newQuestion, correctAnswer: index })}
                            className="w-4 h-4"
                          />
                          <input
                            type="text"
                            value={answer}
                            onChange={(e) => {
                              const newAnswers = [...newQuestion.answers];
                              newAnswers[index] = e.target.value;
                              setNewQuestion({ ...newQuestion, answers: newAnswers });
                            }}
                            placeholder={`Answer ${String.fromCharCode(65 + index)} *`}
                            required
                            className="flex-1 px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="mb-3">
                      <label className="font-pixel text-[10px] text-gray-400">TIMER (SECONDS)</label>
                      <input
                        type="number"
                        value={newQuestion.timer}
                        onChange={(e) => setNewQuestion({ ...newQuestion, timer: parseInt(e.target.value) })}
                        min={10}
                        max={60}
                        className="w-full px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white"
                      />
                    </div>

                    <BlockButton type="submit" variant="gold" className="w-full" disabled={savingQuestion}>
                      {savingQuestion ? 'SAVING...' : (editingQuestionId ? 'UPDATE QUESTION' : 'SAVE QUESTION')}
                    </BlockButton>
                  </form>
                )}

                {questions.length === 0 ? (
                  <p className="font-pixel text-xs text-gray-400 text-center py-4">
                    NO QUESTIONS YET. ADD SOME TO START!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {questions.map((q, index) => (
                      <div key={q._id} className="flex items-center justify-between p-2 bg-dark-bg border-2 border-gray-700">
                        <span className="font-pixel text-xs text-white">
                          {index + 1}. {q.title || q.questionText.substring(0, 30)}...
                        </span>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleEditQuestion(q)}
                            className="text-minecraft-gold hover:text-yellow-400"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button 
                            onClick={() => handleDeleteQuestion(q._id)}
                            className="text-minecraft-redstone hover:text-red-400"
                            title="Delete"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Start Game (Host only) */}
            {isHost && (
              <div className="card-minecraft p-4 space-y-3">
                <BlockButton 
                  onClick={handleStartGame} 
                  variant="gold" 
                  className="w-full"
                  disabled={questions.length < 3}
                >
                  {questions.length < 3 
                    ? `NEED AT LEAST ${3 - questions.length} MORE QUESTION${questions.length < 2 ? 'S' : ''}` 
                    : 'START GAME'}
                </BlockButton>
                
                <BlockButton 
                  onClick={handleCloseLobby} 
                  variant="red" 
                  className="w-full"
                >
                  CLOSE LOBBY
                </BlockButton>
              </div>
            )}
          </div>

          {/* Right Column - Chat */}
          <div>
            <Chat socket={socket} lobbyId={lobbyId} username={user?.username} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default LobbyRoom;
