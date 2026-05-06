export const Timer = ({ timeLeft, maxTime }) => {
  const percentage = (timeLeft / maxTime) * 100;
  
  const getColor = () => {
    if (percentage > 60) return 'bg-minecraft-grass';
    if (percentage > 30) return 'bg-minecraft-gold';
    return 'bg-minecraft-redstone';
  };

  // Emit tick sound event
  if (typeof window !== 'undefined' && window.__timerTickEvent) {
    window.__timerTickEvent(timeLeft);
  }

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2">
        <span className="font-pixel text-xs text-gray-400">TIME</span>
        <span className={`font-pixel text-lg ${timeLeft <= 5 ? 'text-minecraft-redstone animate-pulse' : 'text-white'}`}>
          {timeLeft}s
        </span>
      </div>
      <div className="h-4 bg-dark-bg border-2 border-gray-700">
        <div 
          className={`h-full transition-all duration-1000 ${getColor()}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default Timer;