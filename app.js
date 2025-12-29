import http, { createServer } from 'http';
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import userRoutes from './routes/user.route.js';
import postRoute from './routes/post.route.js';
import { Server } from 'socket.io';

const app = express();
const server = createServer(app);

export const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['Get', 'POST', 'PUT', 'DELETE'],
  },
});

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  socket.on('joinPost', (postId) => {
    socket.join(`postId:${postId}`);
  });

  socket.on('leavePost', (postId) => {
    socket.leave(`post:${postId}`);
  });

  socket.on('newComment', ({ postId, comment }) => {
    if (!postId || !comment?.trim()) return;

    io.to(`postId:${postId}`).emit('commentAdded', {
      comment: comment.trim(),
      createdAt: new Date().toString(),
    });
  });

  socket.on('disconnect', (socket) => {
    console.log('socket disconnected', socket.id);
  });
});

app.use(express.json());
app.use('/api/user', userRoutes);
app.use('uploads', express.static('uploads'));
app.use(express.static('./public'));

app.use('/api/post', postRoute);

const port = process.env.PORT || 5173;
const mongoURI = process.env.MONGODB_URI;

// mongodb connection
const connectDB = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('mongoDB connection failed:', error);
    process.exit(1);
  }
};

app.get('/', (req, res) => {
  return res.sendFile('/public/index.html');
});

server.listen(port, () => {
  connectDB();
  console.log(`Server is running on port: ${port}`);
});

export { app, server };
