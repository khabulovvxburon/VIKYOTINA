import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { SoundProvider } from './context/SoundContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateLobby from './pages/CreateLobby';
import JoinLobby from './pages/JoinLobby';
import LobbyRoom from './pages/LobbyRoom';
import Quiz from './pages/Quiz';

function App() {
  return (
    <SoundProvider>
      <AuthProvider>
        <SocketProvider>
          <Router>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/create-lobby" element={<CreateLobby />} />
              <Route path="/join-lobby" element={<JoinLobby />} />
              <Route path="/lobby/:lobbyId" element={<LobbyRoom />} />
              <Route path="/game/:lobbyId" element={<Quiz />} />
            </Routes>
          </Router>
        </SocketProvider>
      </AuthProvider>
    </SoundProvider>
  );
}

export default App;
