import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PixelInput from '../components/PixelInput';
import BlockButton from '../components/BlockButton';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (username.length < 3 || username.length > 20) {
      setError('Username must be 3-20 characters');
      return;
    }

    setLoading(true);

    try {
      await register(username, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card-minecraft p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-minecraft-gold border-4 border-gray-700 flex items-center justify-center" style={{ boxShadow: '4px 4px 0 #000' }}>
              <span className="text-2xl text-black">✨</span>
            </div>
            <h1 className="font-pixel text-lg text-minecraft-gold">REGISTER</h1>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-minecraft-redstone/20 border-2 border-minecraft-redstone">
              <p className="font-pixel text-xs text-minecraft-redstone text-center">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <PixelInput
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Player123"
              required
            />
            <PixelInput
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
            />
            <PixelInput
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
            />
            <PixelInput
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••"
              required
            />

            <BlockButton 
              type="submit" 
              variant="gold" 
              className="w-full mt-4"
              disabled={loading}
            >
              {loading ? 'LOADING...' : 'REGISTER'}
            </BlockButton>
          </form>

          <div className="mt-6 text-center">
            <p className="font-pixel text-xs text-gray-400">
              ALREADY HAVE ACCOUNT?{' '}
              <Link to="/login" className="text-minecraft-gold hover:underline">
                LOGIN
              </Link>
            </p>
          </div>
        </div>

        <div className="text-center mt-4">
          <Link to="/" className="font-pixel text-xs text-gray-500 hover:text-gray-400">
            ← BACK TO HOME
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
