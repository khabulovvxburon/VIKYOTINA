import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  lobby: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lobby',
    required: true
  },
  title: {
    type: String,
    default: '',
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  mediaType: {
    type: String,
    enum: ['none', 'image', 'video'],
    default: 'none'
  },
  mediaUrl: {
    type: String,
    default: ''
  },
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  answers: [{
    type: String,
    required: true
  }],
  correctAnswer: {
    type: Number,
    required: true,
    min: 0,
    max: 3
  },
  timer: {
    type: Number,
    default: 30,
    min: 10,
    max: 60
  },
  order: {
    type: Number,
    default: 0
  }
});

export default mongoose.model('Question', questionSchema);
