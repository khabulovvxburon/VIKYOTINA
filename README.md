# Minecraft Quiz - Real-Time Multiplayer Quiz Platform

A full-stack MERN application with Minecraft-inspired design, real-time multiplayer, and media uploads.

## Features

- 🔐 User Authentication (JWT)
- 🎮 Create/Join Quiz Lobbies
- 👥 Real-time Player Updates (Socket.io)
- 🖼️ Media Support (Images/Videos via Cloudinary)
- ⏱️ Live Countdown Timer
- 🏆 Real-time Leaderboard
- 💬 In-Lobby Chat
- 🎨 Minecraft-inspired Pixel UI

## Tech Stack

- **Frontend:** React 18 + Vite + TailwindCSS
- **Backend:** Node.js + Express.js
- **Database:** MongoDB + Mongoose
- **Real-time:** Socket.io
- **Media:** Cloudinary
- **Auth:** JWT

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Cloudinary account (for media uploads)

## Installation

1. **Clone and install dependencies:**

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

2. **Configure environment variables:**

Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/minecraftquiz
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Running the Application

**Terminal 1 - Start MongoDB (if local):**
```bash
mongod
```

**Terminal 2 - Start Server:**
```bash
cd server
npm start
```

**Terminal 3 - Start Client:**
```bash
cd client
npm run dev
```

Open http://localhost:5173

## 🚀 Deploy to Render

### Step 1: Prepare Your Account

1. Create a [Render account](https://render.com)
2. Set up accounts on:
   - [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free tier)
   - [Cloudinary](https://cloudinary.com) (free tier for media uploads)

### Step 2: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Step 3: Create MongoDB Atlas Database

1. Create a free cluster on MongoDB Atlas
2. Create a database user with username/password
3. Whitelist `0.0.0.0/0` (allow access from anywhere)
4. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/dbname`)

### Step 4: Deploy Backend (Web Service)

1. On Render dashboard, click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure:
   - **Name:** `minecraft-quiz-server`
   - **Root Directory:** `server`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free tier (starter)

4. Add Environment Variables:
   ```
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=<your-mongodb-atlas-connection-string>
   JWT_SECRET=<generate-a-strong-random-string>
   CLOUDINARY_CLOUD_NAME=<your-cloudinary-cloud-name>
   CLOUDINARY_API_KEY=<your-cloudinary-api-key>
   CLOUDINARY_API_SECRET=<your-cloudinary-api-secret>
   FRONTEND_URL=https://<your-frontend-url>.onrender.com
   ```

5. Click **"Create Web Service"**

### Step 5: Deploy Frontend (Static Site)

1. On Render dashboard, click **"New +"** → **"Static Site"**
2. Connect your GitHub repository
3. Configure:
   - **Name:** `minecraft-quiz-client`
   - **Root Directory:** `client`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`

4. Add Environment Variables:
   ```
   VITE_API_URL=https://<your-backend-url>.onrender.com
   ```

5. Click **"Create Static Site"**

### Step 6: Update CORS Settings

After deploying, update the server's CORS configuration in `server/index.js`:

```javascript
const corsOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
  origin: [corsOrigin, 'http://localhost:5173'],
  credentials: true
}));

const io = new Server(httpServer, {
  cors: {
    origin: [corsOrigin, 'http://localhost:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});
```

### Step 7: Test Your Deployment

1. Visit your frontend URL
2. Register a new account
3. Create a lobby and test the game

## How to Play

1. **Register** an account
2. **Create a Lobby** as host
3. **Add Questions** with optional media
4. **Share Lobby ID** with friends
5. **Start Game** when ready
6. **Answer** questions in real-time
7. **Compete** for the highest score!

## Project Structure

```
├── server/
│   ├── config/       # Database config
│   ├── controllers/  # API logic
│   ├── middleware/   # Auth middleware
│   ├── models/       # Mongoose schemas
│   ├── routes/       # Express routes
│   ├── socket/       # Socket.io handlers
│   └── index.js      # Entry point
│
├── client/
│   ├── src/
│   │   ├── components/  # Reusable UI
│   │   ├── context/     # React contexts
│   │   ├── pages/       # Page components
│   │   └── ...
│   └── ...
│
├── render.yaml       # Render deployment config
└── SPEC.md           # Full specification
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Lobbies
- `GET /api/lobbies` - List active lobbies
- `POST /api/lobbies` - Create lobby
- `GET /api/lobbies/:id` - Get lobby
- `POST /api/lobbies/:id/join` - Join lobby
- `DELETE /api/lobbies/:id/leave` - Leave lobby
- `POST /api/lobbies/:id/questions` - Add question
- `POST /api/lobbies/:id/start` - Start game
- `POST /api/lobbies/:id/answer` - Submit answer

### Upload
- `POST /api/upload` - Upload media file

## Troubleshooting

### Backend won't start
- Check MongoDB connection string is correct
- Verify all environment variables are set
- Check Render logs for error messages

### Frontend can't connect to backend
- Ensure `VITE_API_URL` is set correctly in frontend
- Check CORS settings in backend
- Verify backend service is running

### Socket.io not connecting
- Ensure backend URL uses `wss://` for HTTPS
- Check that `withCredentials` is enabled in socket config

## License

MIT