import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useAuth } from '../context/AuthContext';
import PixelInput from '../components/PixelInput';
import BlockButton from '../components/BlockButton';

const CreateLobby = () => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [authLoading, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Lobby name is required');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/lobbies`, {
        name: name.trim(),
        password: password || undefined,
        maxPlayers: parseInt(maxPlayers)
      });
      navigate(`/lobby/${res.data.lobbyId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create lobby');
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
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <p className="font-pixel text-xs text-gray-400">REDIRECTING...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-minecraft p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-wood border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl text-white">🏠</span>
            </div>
            <h1 className="font-pixel text-lg text-minecraft-wood">CREATE LOBBY</h1>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-minecraft-redstone/20 border-2 border-minecraft-redstone">
              <p className="font-pixel text-xs text-minecraft-redstone text-center">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <PixelInput
              label="Lobby Name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="MY QUIZ LOBBY"
              required
            />

            <PixelInput
              label="Password (Optional)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="LEAVE EMPTY FOR PUBLIC"
            />

            <div className="mb-4">
              <label className="block font-pixel text-xs text-gray-400 mb-2">
                MAX PLAYERS
              </label>
              <div className="flex gap-2">
                {[4, 6, 8, 10, 15, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setMaxPlayers(num)}
                    className={`flex-1 py-2 font-pixel text-xs border-2 ${
                      maxPlayers === num
                        ? 'bg-minecraft-grass text-white border-gray-700'
                        : 'bg-dark-card text-gray-400 border-gray-600 hover:border-gray-500'
                    }`}
                    style={{ boxShadow: maxPlayers === num ? '2px 2px 0 #000' : 'none' }}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <BlockButton 
              type="submit" 
              variant="gold" 
              className="w-full mt-4"
              disabled={loading}
            >
              {loading ? 'CREATING...' : 'CREATE LOBBY'}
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

export default CreateLobby;
