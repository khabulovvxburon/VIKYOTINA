import mongoose from 'mongoose';

const lobbySchema = new mongoose.Schema({
  lobbyId: {
    type: String,
    required: true,
    unique: true,
    default: function() {
      return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
  },
  name: {
    type: String,
    required: [true, 'Lobby name is required'],
    trim: true,
    maxlength: [50, 'Lobby name cannot exceed 50 characters']
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  password: {
    type: String,
    select: false
  },
  players: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    avatar: String,
    score: {
      type: Number,
      default: 0
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isReady: {
      type: Boolean,
      default: false
    },
    lastAnswer: {
      answerIndex: Number,
      time: Number,
      isCorrect: Boolean,
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question'
      }
    }
  }],
  maxPlayers: {
    type: Number,
    default: 10,
    min: 2,
    max: 20
  },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'finished'],
    default: 'waiting'
  },
  currentQuestion: {
    type: Number,
    default: -1
  },
  currentQuestionStartTime: {
    type: Date,
    default: null
  },
  questionOrder: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: function() {
      return new Date(Date.now() + 4 * 60 * 60 * 1000); // 4 hours from creation
    },
    index: { expireAfterSeconds: 0 } // MongoDB TTL index for auto-deletion
  }
});

export default mongoose.model('Lobby', lobbySchema);
