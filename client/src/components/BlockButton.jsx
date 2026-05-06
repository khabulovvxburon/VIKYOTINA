import { useSound } from '../context/SoundContext';

export const BlockButton = ({ children, onClick, variant = 'green', className = '', disabled = false, ...props }) => {
  const { play } = useSound();
  
  const handleClick = (e) => {
    play('click');
    if (onClick) onClick(e);
  };
  
  const baseClasses = 'px-4 py-2 font-pixel text-xs uppercase tracking-wider transition-all duration-100';
  
  const variants = {
    green: 'bg-minecraft-grass text-white border-2 border-gray-700 hover:bg-minecraft-grass-dark',
    red: 'bg-minecraft-redstone text-white border-2 border-gray-700 hover:bg-red-700',
    gold: 'bg-minecraft-gold text-black border-2 border-gray-700 hover:bg-yellow-600',
    diamond: 'bg-minecraft-diamond text-black border-2 border-gray-700 hover:bg-cyan-400',
    wood: 'bg-minecraft-wood text-white border-2 border-gray-700 hover:bg-minecraft-wood-dark',
    stone: 'bg-minecraft-stone text-black border-2 border-gray-700 hover:bg-gray-500'
  };

  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:-translate-y-0.5';

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`${baseClasses} ${variants[variant]} ${disabledClasses} ${className}`}
      style={{
        boxShadow: disabled ? '2px 2px 0 #000' : '4px 4px 0 #000',
      }}
      {...props}
    >
      {children}
    </button>
  );
};

export default BlockButton;
