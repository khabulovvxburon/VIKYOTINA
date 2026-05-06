import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import PixelInput from '../components/PixelInput';
import BlockButton from '../components/BlockButton';

const JoinLobby = () => {
  const [searchParams] = useSearchParams();
  const [lobbyId, setLobbyId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  // Pre-fill lobby ID from URL parameter if present
  useEffect(() => {
    const idFromUrl = searchParams.get('lobbyId');
    if (idFromUrl) {
      setLobbyId(idFromUrl.toUpperCase());
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!lobbyId.trim()) {
      setError('Lobby ID is required');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/lobbies/${lobbyId.trim().toUpperCase()}/join`, {
        password: password || undefined
      });
      
      // Join socket room after API join
      if (socket && socket.connected) {
        socket.emit('join_lobby', { lobbyId: res.data.lobbyId });
      }
      
      navigate(`/lobby/${res.data.lobbyId}`);
    } catch (err) {
      if (err.response?.status === 401) {
        setNeedsPassword(true);
        setError('This lobby requires a password');
      } else {
        setError(err.response?.data?.message || 'Failed to join lobby');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <p className="font-pixel text-xs text-gray-400">LOADING...</p>
      </div>
    );
  }

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-minecraft p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-diamond border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl text-black">🚪</span>
            </div>
            <h1 className="font-pixel text-lg text-minecraft-diamond">JOIN LOBBY</h1>
          </div>

          {error && !needsPassword && (
            <div className="mb-4 p-3 bg-minecraft-redstone/20 border-2 border-minecraft-redstone">
              <p className="font-pixel text-xs text-minecraft-redstone text-center">{error}</p>
            </div>
          )}

          {needsPassword && (
            <div className="mb-4 p-3 bg-minecraft-gold/20 border-2 border-minecraft-gold">
              <p className="font-pixel text-xs text-minecraft-gold text-center">THIS LOBBY IS PASSWORD PROTECTED</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <PixelInput
              label="Lobby ID"
              type="text"
              value={lobbyId}
              onChange={(e) => setLobbyId(e.target.value.toUpperCase())}
              placeholder="ABC123"
              required
            />

            {needsPassword && (
              <PixelInput
                label="Lobby Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ENTER PASSWORD"
                required
              />
            )}

            <BlockButton 
              type="submit" 
              variant="diamond" 
              className="w-full mt-4"
              disabled={loading}
            >
              {loading ? 'JOINING...' : 'JOIN LOBBY'}
            </BlockButton>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => navigate('/dashboard')} 
              className="font-pixel text-xs text-gray-500 hover:text-gray-400"
            >
              ← BACK TO DASHBOARD
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinLobby;
