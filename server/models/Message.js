import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  lobby: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lobby',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  avatar: {
    type: String,
    default: ''
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

messageSchema.index({ lobby: 1, timestamp: -1 });

export default mongoose.model('Message', messageSchema);
