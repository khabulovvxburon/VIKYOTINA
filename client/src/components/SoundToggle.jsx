import { useSound } from '../context/SoundContext';
import { useAuth } from '../context/AuthContext';

const SoundToggle = () => {
  const { enabled, setEnabled } = useSound();
  const { user } = useAuth();

  return (
    <button
      onClick={() => setEnabled(!enabled)}
      className="p-2 bg-dark-card border-2 border-gray-600 hover:border-minecraft-grass transition-colors"
      style={{ boxShadow: '2px 2px 0 #000' }}
      title={enabled ? 'Выключить звук' : 'Включить звук'}
    >
      {enabled ? (
        <span className="text-xl">🔊</span>
      ) : (
        <span className="text-xl">🔇</span>
      )}
    </button>
  );
};

export default SoundToggle;
