export const Leaderboard = ({ players = [], currentUserId }) => {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  const getMedal = (index) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return null;
  };

  const getRankColor = (index) => {
    if (index === 0) return 'text-minecraft-gold';
    if (index === 1) return 'text-gray-400';
    if (index === 2) return 'text-amber-700';
    return 'text-gray-500';
  };

  return (
    <div className="card-minecraft p-4">
      <h3 className="font-pixel text-xs text-minecraft-gold mb-4 text-center">LEADERBOARD</h3>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {sortedPlayers.map((player, index) => {
          const playerId = player.user?._id || player.user;
          const isCurrentUser = playerId === currentUserId || player.username === currentUserId;
          
          return (
            <div 
              key={index} 
              className={`flex items-center gap-2 p-2 ${isCurrentUser ? 'bg-minecraft-grass/20 border border-minecraft-grass' : 'bg-dark-bg'}`}
            >
              <span className={`font-pixel text-xs w-6 ${getRankColor(index)}`}>
                #{index + 1}
              </span>
              {getMedal(index) && <span className="text-sm">{getMedal(index)}</span>}
              <div className="w-6 h-6 bg-dark-card border border-gray-600 overflow-hidden">
                <img 
                  src={player.avatar || player.user?.avatar || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${player.username}`} 
                  alt=""
                  className="w-full h-full"
                />
              </div>
              <span className="flex-1 font-pixel text-xs truncate text-white">
                {player.username}
              </span>
              <span className="font-pixel text-xs text-minecraft-diamond">
                {player.score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Leaderboard;
