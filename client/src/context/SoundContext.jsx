import { createContext, useContext, useState, useEffect, useRef } from 'react';

const SoundContext = createContext();

export const SoundProvider = ({ children }) => {
  const [enabled, setEnabled] = useState(true);
  const [volume, setVolume] = useState(0.5);
  const audioContextRef = useRef(null);

  useEffect(() => {
    if (enabled && !audioContextRef.current) {
      // Initialize Web Audio API
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [enabled]);

  const playTone = (frequency, duration, type = 'square', volumeLevel = volume * 0.1) => {
    if (!enabled || !audioContextRef.current) return;
    
    const audioContext = audioContextRef.current;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(volumeLevel, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  };

  const playMultiTone = (frequencies, duration, type = 'square') => {
    if (!enabled || !audioContextRef.current) return;
    
    frequencies.forEach((freq, i) => {
      setTimeout(() => {
        playTone(freq, duration, type);
      }, i * 80);
    });
  };

  const play = (soundName) => {
    if (!enabled) return;
    
    try {
      switch (soundName) {
        case 'correct':
          // Victory sound - ascending notes
          playMultiTone([523.25, 659.25, 783.99, 1046.50], 0.12, 'square');
          break;
        case 'wrong':
          // Error sound - descending low tones
          playMultiTone([200, 150], 0.2, 'sawtooth');
          break;
        case 'timer':
          // Timer tick - high pitched beep
          playTone(1200, 0.08, 'square', volume * 0.08);
          break;
        case 'timer_urgent':
          // Urgent timer tick (last 3 seconds) - faster, louder
          playTone(1500, 0.1, 'sawtooth', volume * 0.15);
          break;
        case 'win':
          // Win sound - full chord
          playMultiTone([523.25, 659.25, 783.99, 1046.50, 1318.51], 0.15, 'square');
          break;
        case 'click':
          // Click sound - short beep
          playTone(800, 0.05, 'square', volume * 0.08);
          break;
        case 'start':
          // Game start sound
          playMultiTone([392, 523.25, 659.25, 783.99], 0.1, 'square');
          break;
        case 'time_up':
          // Time up sound - urgent alarm
          playMultiTone([440, 440, 440], 0.15, 'sawtooth');
          break;
        default:
          break;
      }
    } catch (e) {
      console.error('Sound error:', e);
    }
  };

  return (
    <SoundContext.Provider value={{ enabled, setEnabled, volume, setVolume, play }}>
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => useContext(SoundContext);
