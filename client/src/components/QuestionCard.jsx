export const QuestionCard = ({ question, showAnswer = false, selectedAnswer = null, onSelectAnswer, disabled = false, answeredCount = 0, totalPlayers = 0 }) => {
  // Fix Cloudinary video URL if needed
  const getVideoUrl = () => {
    if (!question.mediaUrl) return '';
    let videoUrl = question.mediaUrl;
    if (videoUrl.includes('cloudinary.com') && !videoUrl.includes('/video/')) {
      videoUrl = videoUrl.replace('/upload/', '/video/upload/');
    }
    return videoUrl;
  };

  // Convert YouTube URL to embed format
  const getYouTubeEmbedUrl = (url) => {
    if (!url) return '';
    
    // Handle Shorts
    if (url.includes('shorts/')) {
      const videoId = url.split('shorts/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Handle youtu.be
    if (url.includes('youtu.be')) {
      const videoId = url.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Handle youtube.com/watch?v=
    if (url.includes('youtube.com') && url.includes('v=')) {
      const videoId = url.split('v=')[1].split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    return url;
  };

  return (
    <div className={`card-minecraft p-6 transition-all duration-300 ${showAnswer ? 'scale-[1.02]' : ''}`}>
      {question.title && (
        <h3 className="font-pixel text-sm text-minecraft-gold mb-4 text-center">
          {question.title}
        </h3>
      )}

      {question.mediaType !== 'none' && question.mediaUrl && (
        <div className="mb-4 flex justify-center">
          {question.mediaType === 'image' ? (
            <img 
              src={question.mediaUrl} 
              alt="Question media"
              className="max-w-full w-full h-auto max-h-[60vh] object-contain border-4 border-gray-700"
              style={{ imageRendering: 'pixelated' }}
            />
          ) : question.mediaType === 'video' ? (
            // Check if it's a YouTube link
            question.mediaUrl.includes('youtube.com') || question.mediaUrl.includes('youtu.be') ? (
              <div className="w-full max-w-2xl aspect-video border-4 border-gray-700">
                <iframe
                  src={getYouTubeEmbedUrl(question.mediaUrl)}
                  title="Video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            ) : (
              // Direct video file (including Cloudinary)
              <video 
                controls
                className="max-w-full w-full h-auto max-h-[60vh] border-4 border-gray-700"
                preload="metadata"
              >
                <source src={getVideoUrl()} />
                Ваш браузер не поддерживает видео.
              </video>
            )
          ) : null}
        </div>
      )}

      <p className="font-pixel text-sm text-white text-center mb-6 leading-relaxed">
        {question.questionText}
      </p>

      {/* Answered Count Indicator */}
      <div className="flex items-center justify-center gap-2 mb-4 p-2 bg-dark-bg border-2 border-minecraft-wood rounded">
        <span className="font-pixel text-xs text-gray-400">ОТВЕТИЛИ:</span>
        <span className="font-pixel text-sm text-minecraft-diamond">{answeredCount}</span>
        <span className="font-pixel text-xs text-gray-500">/ {totalPlayers}</span>
        <span className="text-minecraft-gold">👥</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {question.answers?.map((answer, index) => {
          let buttonClass = 'btn-minecraft';
          
          if (showAnswer) {
            if (index === question.correctAnswer) {
              // Correct answer - green
              buttonClass = 'btn-minecraft-green animate-pulse';
            } else if (index === selectedAnswer && index !== question.correctAnswer) {
              // Wrong answer selected by user - red
              buttonClass = 'btn-minecraft-red opacity-80';
            } else {
              // Other answers - dimmed
              buttonClass = 'btn-minecraft opacity-40';
            }
          } else if (selectedAnswer === index) {
            buttonClass = 'btn-minecraft-diamond';
          }

          return (
            <button
              key={index}
              onClick={() => onSelectAnswer(index)}
              disabled={disabled}
              className={`${buttonClass} text-left transition-all duration-200`}
            >
              <span className="mr-2 text-minecraft-gold">
                {String.fromCharCode(65 + index)}.
              </span>
              {answer}
              {showAnswer && index === question.correctAnswer && (
                <span className="ml-2">✓</span>
              )}
              {showAnswer && index === selectedAnswer && index !== question.correctAnswer && (
                <span className="ml-2">✗</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuestionCard;
