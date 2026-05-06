import { useEffect, useState } from 'react';

const ScorePopup = ({ score, isVisible, onClose, multiplier = 1 }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isVisible) {
      const randomX = Math.random() * 100 - 50;
      const randomY = Math.random() * 100 - 50;
      setPosition({ x: randomX, y: randomY });
      
      const timer = setTimeout(onClose, 1500);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <div 
      className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
      style={{ transform: `translate(-50%, -50%) translate(${position.x}px, ${position.y}px)` }}
    >
      <div className="animate-bounce">
        <div className={`px-6 py-3 font-pixel text-lg border-4 border-gray-700 mb-2 ${multiplier > 1 ? 'bg-minecraft-gold text-black animate-pulse-glow' : 'bg-minecraft-emerald text-black'}`} 
             style={{ boxShadow: '6px 6px 0 #000' }}>
          +{score} PTS!
          {multiplier > 1 && (
            <div className="text-sm mt-1">🔥 x{multiplier}!</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScorePopup;
