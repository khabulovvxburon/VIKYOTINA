import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../config';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import BlockButton from '../components/BlockButton';
import SoundToggle from '../components/SoundToggle';

const Dashboard = () => {
  const { user, loading, logout } = useAuth();
  const { play } = useSound();
  const navigate = useNavigate();
  const [lobbies, setLobbies] = useState([]);
  const [joinId, setJoinId] = useState('');
  const [fetching, setFetching] = useState(true);
  const [joining, setJoining] = useState(null); // Track which lobby is being joined

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    fetchLobbies();
  }, [user, loading, navigate]);

  const fetchLobbies = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/lobbies`);
      setLobbies(res.data);
    } catch (err) {
      console.error('Failed to fetch lobbies:', err);
    } finally {
      setFetching(false);
    }
  };

  const handleJoinLobby = async (lobbyId) => {
    setJoining(lobbyId);
    try {
      console.log('Joining lobby:', lobbyId);
      const res = await axios.post(`${API_BASE_URL}/api/lobbies/${lobbyId}/join`, {});
      console.log('Join response:', res.data);
      play('click');
      navigate(`/lobby/${lobbyId}`);
    } catch (err) {
      console.error('Join lobby error:', err);
      if (err.response?.status === 401) {
        // Lobby requires password - redirect to join page
        navigate(`/join-lobby?lobbyId=${lobbyId}`);
      } else if (err.response?.status === 403 || err.response?.status === 401) {
        // Auth error - check if token is valid
        console.error('Auth error, token:', localStorage.getItem('token') ? 'EXISTS' : 'MISSING');
        alert(err.response?.data?.message || 'Failed to join lobby');
      } else {
        alert(err.response?.data?.message || 'Failed to join lobby');
      }
    } finally {
      setJoining(null);
    }
  };

  const handleJoinById = async (e) => {
    e.preventDefault();
    if (!joinId.trim()) return;

    const lobbyId = joinId.trim().toUpperCase();
    setJoining(lobbyId);

    try {
      await axios.post(`${API_BASE_URL}/api/lobbies/${lobbyId}/join`, {});
      navigate(`/lobby/${lobbyId}`);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate(`/join-lobby?lobbyId=${lobbyId}`);
      } else {
        alert(err.response?.data?.message || 'Failed to join lobby');
      }
    } finally {
      setJoining(null);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg">
      {/* Header */}
      <header className="p-4 border-b-4 border-minecraft-wood bg-dark-card">
        <div className="container mx-auto flex justify-between items-center">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-minecraft-grass border-2 border-gray-700 flex items-center justify-center">
              <span className="text-white text-sm">?</span>
            </div>
            <span className="font-pixel text-xs text-minecraft-grass">MINECRAFT QUIZ</span>
          </Link>
          <div className="flex items-center gap-4">
            <SoundToggle />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-dark-bg border-2 border-gray-600 overflow-hidden">
                <img src={user?.avatar} alt="" className="w-full h-full" />
              </div>
              <span className="font-pixel text-xs text-white">{user?.username}</span>
            </div>
            <button onClick={() => { play('click'); logout(); }} className="font-pixel text-xs text-gray-400 hover:text-white">
              LOGOUT
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="card-minecraft p-6">
            <h2 className="font-pixel text-sm text-minecraft-gold mb-4">CREATE NEW LOBBY</h2>
            <p className="font-pixel text-xs text-gray-400 mb-4">
              HOST YOUR OWN QUIZ AND INVITE FRIENDS
            </p>
            <Link to="/create-lobby">
              <BlockButton variant="gold" className="w-full">
                CREATE LOBBY
              </BlockButton>
            </Link>
          </div>

          <div className="card-minecraft p-6">
            <h2 className="font-pixel text-sm text-minecraft-grass mb-4">JOIN BY ID</h2>
            <form onSubmit={handleJoinById} className="space-y-4">
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value.toUpperCase())}
                placeholder="ENTER LOBBY ID"
                className="w-full px-3 py-2 font-pixel text-xs bg-dark-bg border-2 border-gray-600 text-white focus:outline-none focus:border-minecraft-grass"
              />
              <BlockButton type="submit" variant="green" className="w-full" disabled={joining !== null}>
                {joining ? 'JOINING...' : 'JOIN LOBBY'}
              </BlockButton>
            </form>
          </div>
        </div>

        {/* Active Lobbies */}
        <div className="card-minecraft p-6">
          <h2 className="font-pixel text-sm text-white mb-4">ACTIVE LOBBIES</h2>
          
          {fetching ? (
            <div className="text-center py-8">
              <p className="font-pixel text-xs text-gray-400">LOADING...</p>
            </div>
          ) : lobbies.length === 0 ? (
            <div className="text-center py-8">
              <p className="font-pixel text-xs text-gray-400">NO ACTIVE LOBBIES</p>
              <Link to="/create-lobby" className="font-pixel text-xs text-minecraft-gold hover:underline mt-2 inline-block">
                CREATE ONE NOW
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {lobbies.map((lobby) => (
                <div key={lobby.lobbyId} className="flex items-center justify-between p-3 bg-dark-bg border-2 border-gray-700">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-pixel text-xs text-white">{lobby.name}</h3>
                      {lobby.password && <span className="text-xs">🔒</span>}
                    </div>
                    <p className="font-pixel text-[10px] text-gray-500">
                      ID: {lobby.lobbyId} • {lobby.players.length}/{lobby.maxPlayers} PLAYERS
                    </p>
                  </div>
                  <button
                    onClick={() => handleJoinLobby(lobby.lobbyId)}
                    disabled={joining === lobby.lobbyId}
                    className="btn-minecraft text-[10px]"
                  >
                    {joining === lobby.lobbyId ? 'JOINING...' : 'JOIN'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
