import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [20, 'Username cannot exceed 20 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  avatar: {
    type: String,
    default: function() {
      const avatars = [
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player1',
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player2',
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player3',
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player4',
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player5',
        'https://api.dicebear.com/7.x/pixel-art/svg?seed=player6'
      ];
      return avatars[Math.floor(Math.random() * avatars.length)];
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
