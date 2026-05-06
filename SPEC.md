# Minecraft Quiz - Real-Time Multiplayer Quiz Platform

## Project Overview
- **Project Name:** Minecraft Quiz
- **Type:** Full-stack Web Application (MERN + Socket.io)
- **Core Functionality:** Real-time multiplayer quiz platform with lobby system, media uploads, and live scoring
- **Target Users:** Gamers, quiz enthusiasts, streamers

## Tech Stack
- **Frontend:** React 18 + Vite + TailwindCSS
- **Backend:** Node.js + Express.js
- **Database:** MongoDB + Mongoose
- **Real-time:** Socket.io
- **Media:** Cloudinary
- **Auth:** JWT

## UI/UX Specification

### Design System - Minecraft Theme

#### Color Palette
- **Primary:** `#5C9E6F` (Minecraft grass green)
- **Secondary:** `#8B8B6F` (Dirt/block brown)
- **Accent:** `#3D8B40` (Dark green)
- **Background:** `#1A1A1A` (Dark)
- **Surface:** `#2D2D2D` (Card background)
- **Surface Light:** `#3D3D3D` (Hover states)
- **Text Primary:** `#FFFFFF`
- **Text Secondary:** `#AAAAAA`
- **Gold:** `#FFD700` (1st place)
- **Silver:** `#C0C0C0` (2nd place)
- **Bronze:** `#CD7F32` (3rd place)
- **Error:** `#FF5555`
- **Success:** `#55FF55`

#### Typography
- **Font Family:** 'Press Start 2P' (Google Fonts) - pixel font
- **Fallback:** monospace
- **Heading Sizes:** 
  - H1: 2rem
  - H2: 1.5rem
  - H3: 1.25rem
- **Body:** 0.875rem

#### Spacing System
- Base unit: 4px
- Common: 8px, 16px, 24px, 32px

#### Visual Effects
- Block-style buttons (pixel borders)
- Box shadows: `4px 4px 0 #000` (retro shadow)
- Hover: slight translate (-2px, -2px) + deeper shadow
- Transitions: 100ms (snappy game feel)
- Pixelated images (image-rendering: pixelated)

### Pages

#### 1. Home Page (`/`)
- Hero section with game title
- "Play Now" CTA button
- Feature highlights
- Animated Minecraft-style background

#### 2. Auth Pages (`/login`, `/register`)
- Pixel-style form inputs
- Username/password fields
- Toggle between login/register
- Error messages with Minecraft styling

#### 3. Dashboard (`/dashboard`)
- User stats display
- Create Lobby button
- Active lobbies list
- Join lobby by ID input

#### 4. Create Lobby (`/create-lobby`)
- Lobby name input
- Password field (optional)
- Max players selector (2-20)
- Start game button

#### 5. Join Lobby (`/join-lobby`)
- Lobby ID input
- Password input (if required)
- Join button

#### 6. Lobby Room (`/lobby/:id`)
- Player list with avatars
- Host controls (start game)
- Copy lobby ID button
- Chat panel
- Waiting room animation

#### 7. Quiz Screen (`/game/:id`)
- Question display with media
- Countdown timer (visual bar)
- Answer options (4 buttons)
- Real-time score display
- Leaderboard panel

### Components
- `BlockButton` - Minecraft-style button
- `PixelInput` - Pixel-style input field
- `PlayerCard` - Player avatar + name
- `QuestionCard` - Question with media
- `Timer` - Countdown display
- `Leaderboard` - Score ranking
- `Chat` - Lobby chat
- `Modal` - Game modals

## Functionality Specification

### Authentication
- Register: username, email, password
- Login: email + password
- JWT token storage (localStorage)
- Auto-logout on token expiry

### Lobby System
- Create lobby (host gets lobby ID)
- Join with ID + optional password
- Host can kick players
- Host controls game flow
- Max 20 players per lobby

### Quiz Game
- Host creates questions (min 5)
- Each question: title, media (img/video), text, 4 answers, timer (10-60s)
- Questions shuffled for players
- Points: based on speed + correctness
- Real-time leaderboard updates
- Game ends with final results

### Real-time Features (Socket.io)
- `join_lobby` / `leave_lobby`
- `player_joined` / `player_left`
- `start_game` / `next_question`
- `submit_answer` / `update_score`
- `chat_message`

### Media Upload
- Cloudinary integration
- Max file size: 10MB
- Supported: jpg, png, gif, mp4, webm
- Lazy loading for media

## API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Lobbies
- `POST /api/lobbies` (create)
- `GET /api/lobbies` (list active)
- `GET /api/lobbies/:id`
- `POST /api/lobbies/:id/join`
- `DELETE /api/lobbies/:id/leave`
- `DELETE /api/lobbies/:id` (host only)

### Questions
- `POST /api/lobbies/:id/questions`
- `GET /api/lobbies/:id/questions`
- `DELETE /api/lobbies/:id/questions/:qid`

### Games
- `POST /api/lobbies/:id/start`
- `GET /api/lobbies/:id/results`

### Upload
- `POST /api/upload` (multipart/form-data)

## Database Schemas

### User
```javascript
{
  username: String (unique, 3-20 chars),
  email: String (unique, valid email),
  password: String (hashed),
  avatar: String (default: random pixel avatar),
  createdAt: Date
}
```

### Lobby
```javascript
{
  lobbyId: String (unique, 6 chars),
  name: String,
  host: ObjectId (ref: User),
  password: String (optional, hashed),
  players: [{ user: ObjectId, score: Number, joinedAt: Date }],
  maxPlayers: Number (default: 10),
  status: String (waiting/playing/finished),
  questions: [ObjectId],
  currentQuestion: Number,
  createdAt: Date
}
```

### Question
```javascript
{
  lobby: ObjectId (ref: Lobby),
  title: String,
  mediaType: String (image/video/none),
  mediaUrl: String,
  questionText: String,
  answers: [String],
  correctAnswer: Number (0-3),
  timer: Number (seconds, default: 30),
  order: Number
}
```

## Acceptance Criteria

### Core Features
- [ ] User can register and login
- [ ] User can create a lobby
- [ ] User can join lobby with ID
- [ ] Host can add questions with media
- [ ] Real-time player list updates
- [ ] Quiz starts and syncs across players
- [ ] Timer counts down in real-time
- [ ] Scores update live
- [ ] Leaderboard shows rankings
- [ ] Chat works in lobby

### Visual
- [ ] Minecraft pixel font loaded
- [ ] Block-style buttons and inputs
- [ ] Green/brown color scheme
- [ ] Responsive on mobile

### Technical
- [ ] No console errors
- [ ] API returns proper status codes
- [ ] Socket reconnects on disconnect
- [ ] Media uploads to Cloudinary
