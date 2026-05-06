import Message from '../models/Message.js';
import Lobby from '../models/Lobby.js';

export const getChatHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const messages = await Message.find({ lobby: id })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    // Return in chronological order (oldest first)
    res.json(messages.reverse());
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const userId = req.user._id;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const lobby = await Lobby.findOne({ lobbyId: id });
    if (!lobby) {
      return res.status(404).json({ message: 'Lobby not found' });
    }

    const chatMessage = await Message.create({
      lobby: lobby._id,
      user: userId,
      username: req.user.username,
      avatar: req.user.avatar,
      message: message.trim()
    });

    res.status(201).json(chatMessage);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
