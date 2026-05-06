export const PixelInput = ({ label, type = 'text', value, onChange, placeholder, required = false, className = '' }) => {
  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label className="block font-pixel text-xs text-gray-400 mb-2">
          {label}
          {required && <span className="text-minecraft-redstone ml-1">*</span>}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2 font-pixel text-xs bg-dark-card border-2 border-gray-600 text-white focus:outline-none focus:border-minecraft-grass"
        style={{
          boxShadow: 'inset 2px 2px 0 #1A1A1A, inset -2px -2px 0 #404040'
        }}
      />
    </div>
  );
};

export default PixelInput;
