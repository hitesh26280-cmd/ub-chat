const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const JWT_SECRET = process.env.JWT_SECRET || 'chat_secret_key_change_in_prod';

// In-memory store (replace with DB for production)
const users = new Map();       // username -> { username, passwordHash }
const messages = new Map();    // roomId -> [messages]
const onlineUsers = new Map(); // socketId -> username

function getRoomId(a, b) {
  return [a, b].sort().join(':');
}

function getOrCreateRoom(roomId) {
  if (!messages.has(roomId)) messages.set(roomId, []);
  return messages.get(roomId);
}

// ── Auth routes ──────────────────────────────────────────────────────────────

app.post('/api/signup', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username and password required' });
  if (username.length < 3)
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  if (password.length < 4)
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  if (users.has(username.toLowerCase()))
    return res.status(400).json({ error: 'Username already taken' });

  const passwordHash = await bcrypt.hash(password, 10);
  users.set(username.toLowerCase(), { username, passwordHash });
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, username });
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users.get(username?.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid username or password' });
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: 'Invalid username or password' });
  const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, username: user.username });
});

app.get('/api/users', (req, res) => {
  const auth = req.headers.authorization?.split(' ')[1];
  try {
    jwt.verify(auth, JWT_SECRET);
    const list = Array.from(users.values()).map(u => ({
      username: u.username,
      online: Array.from(onlineUsers.values()).includes(u.username)
    }));
    res.json(list);
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
});

// ── Socket.IO ────────────────────────────────────────────────────────────────

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    socket.username = payload.username;
    next();
  } catch {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  const username = socket.username;
  onlineUsers.set(socket.id, username);

  // Notify everyone this user is online
  io.emit('user_status', { username, online: true });

  // Send current online list to newly connected user
  socket.emit('online_users', Array.from(onlineUsers.values()));

  // Load chat history
  socket.on('load_messages', ({ with: otherUser }) => {
    const roomId = getRoomId(username, otherUser);
    const history = getOrCreateRoom(roomId);
    socket.emit('message_history', { with: otherUser, messages: history });
  });

  // Send message
  socket.on('send_message', ({ to, text }) => {
    if (!text?.trim()) return;
    const roomId = getRoomId(username, to);
    const msg = {
      id: Date.now() + Math.random().toString(36).slice(2),
      from: username,
      to,
      text: text.trim(),
      timestamp: new Date().toISOString()
    };
    getOrCreateRoom(roomId).push(msg);

    // Deliver to sender
    socket.emit('new_message', msg);

    // Deliver to recipient if online
    for (const [sid, uname] of onlineUsers) {
      if (uname === to) {
        io.to(sid).emit('new_message', msg);
      }
    }
  });

  // Typing indicator
  socket.on('typing', ({ to, isTyping }) => {
    for (const [sid, uname] of onlineUsers) {
      if (uname === to) {
        io.to(sid).emit('typing', { from: username, isTyping });
      }
    }
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.id);
    // Only mark offline if no other sessions
    const stillOnline = Array.from(onlineUsers.values()).includes(username);
    if (!stillOnline) {
      io.emit('user_status', { username, online: false });
    }
  });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => console.log(`Chat server running on port ${PORT}`));
