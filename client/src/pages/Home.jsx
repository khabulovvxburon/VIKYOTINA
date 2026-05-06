import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import SoundToggle from '../components/SoundToggle';

const Home = () => {
  const { user } = useAuth();
  const { play } = useSound();

  return (
    <div className="min-h-screen bg-dark-bg">
      {/* Minecraft-style Background Pattern */}
      <div className="fixed inset-0 opacity-10" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0zM20 20h20v20H20z' fill='%235C9E6F' fill-opacity='0.4'/%3E%3C/svg%3E")`,
      }} />

      {/* Header */}
      <header className="relative z-10 p-4 flex justify-between items-center border-b-4 border-minecraft-wood">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-minecraft-grass border-4 border-minecraft-grass-dark flex items-center justify-center">
            <span className="text-white text-lg">?</span>
          </div>
          <h1 className="font-pixel text-sm text-minecraft-grass">MINECRAFT QUIZ</h1>
        </div>
        <div className="flex gap-3 items-center">
          <SoundToggle />
          <div className="flex gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-minecraft">
                DASHBOARD
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-minecraft">
                  LOGIN
                </Link>
                <Link to="/register" className="btn-minecraft-gold">
                  REGISTER
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 container mx-auto px-4 py-16">
        <div className="text-center">
          {/* Animated Question Mark Block */}
          <div className="inline-block mb-8 animate-bounce">
            <div className="w-24 h-24 mx-auto bg-minecraft-gold border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '6px 6px 0 #000' }}>
              <span className="text-5xl text-black font-pixel">?</span>
            </div>
          </div>

          <h2 className="font-pixel text-2xl md:text-4xl text-white mb-4">
            REAL-TIME MULTIPLAYER QUIZ
          </h2>
          <p className="font-pixel text-xs text-gray-400 mb-8 max-w-2xl mx-auto">
            CREATE LOBBIES, ADD QUESTIONS WITH MEDIA, AND COMPETE WITH FRIENDS IN REAL-TIME!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/create-lobby" className="btn-minecraft-primary text-lg">
              CREATE LOBBY
            </Link>
            <Link to="/join-lobby" className="btn-minecraft-secondary text-lg">
              JOIN LOBBY
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-6 mt-16">
          <div className="card-minecraft p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-grass border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl">🎮</span>
            </div>
            <h3 className="font-pixel text-xs text-minecraft-grass mb-2">MULTIPLAYER</h3>
            <p className="font-pixel text-[10px] text-gray-400">
              PLAY WITH FRIENDS IN REAL-TIME
            </p>
          </div>

          <div className="card-minecraft p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-diamond border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl">🖼️</span>
            </div>
            <h3 className="font-pixel text-xs text-minecraft-diamond mb-2">MEDIA SUPPORT</h3>
            <p className="font-pixel text-[10px] text-gray-400">
              ADD IMAGES AND VIDEOS TO QUESTIONS
            </p>
          </div>

          <div className="card-minecraft p-6 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-gold border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl">🏆</span>
            </div>
            <h3 className="font-pixel text-xs text-minecraft-gold mb-2">LEADERBOARD</h3>
            <p className="font-pixel text-[10px] text-gray-400">
              COMPETE AND TRACK YOUR SCORES
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t-4 border-minecraft-wood py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="font-pixel text-[10px] text-gray-500">
            MINECRAFT QUIZ © 2024 - BUILT WITH MERN STACK
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
