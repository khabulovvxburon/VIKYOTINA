export const PlayerCard = ({ player, isHost = false, showScore = false }) => {
  return (
    <div className="flex items-center gap-3 p-2 bg-dark-card border-2 border-gray-700">
      <div className="w-10 h-10 bg-dark-bg border-2 border-gray-600 overflow-hidden">
        <img 
          src={player.avatar || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${player.username}`} 
          alt={player.username}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-pixel text-xs truncate text-white">
            {player.username || player.user?.username}
          </span>
          {isHost && (
            <span className="px-1 py-0.5 bg-minecraft-gold text-black text-[8px] font-pixel">
              HOST
            </span>
          )}
        </div>
        {showScore && (
          <span className="font-pixel text-xs text-minecraft-diamond">
            {player.score} pts
          </span>
        )}
      </div>
    </div>
  );
};

export default PlayerCard;
