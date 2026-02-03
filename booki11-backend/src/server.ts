import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { setIO } from './realtime/io';
import { startCricketSyncJobs } from './jobs/cricketSync';
import { startSettlementMonitoring } from './services/offers/settlementMonitor';
import { startRedisCleanup } from './jobs/redisCleanup';
import authRoutes from './routes/authRoutes';
import cricketRoutes from './routes/cricketRoutes';
import bettingRoutes from './routes/bettingRoutes';
import walletRoutes from './routes/walletRoutes';
import p2pRoutes from './routes/p2pRoutes';
import offerRoutes from './routes/offerRoutes';
import manualSettlementRoutes from './routes/manualSettlementRoutes';
import reSettlementRoutes from './routes/reSettlementRoutes';
// import debugRoutes from './routes/debugRoutes'; // Disabled for production
import userMessagesRoutes from './routes/userMessages';
import userManagementRoutes from './routes/userManagementRoutes';
import bankStatsRoutes from './routes/bankStatsRoutes';
import adminStatsRoutes from './routes/adminStatsRoutes';
import adminP2PRoutes from './routes/adminP2PRoutes';
import adminWalletRoutes from './routes/adminWalletRoutes';
import balanceReconciliationRoutes from './routes/balanceReconciliationRoutes';
import matchScheduler from './services/matchScheduler';
import { startOfferSettlementProcessor } from './jobs/offerSettlementProcessor';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow all localhost origins for development
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return callback(null, true);
    }
    
    // Check against environment variable for production
    const allowedOrigins = process.env.FRONTEND_URL 
      ? process.env.FRONTEND_URL.split(',') 
      : [];
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // Reject other origins
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(morgan('combined'));
app.use(cookieParser()); // Enable cookie parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      // Allow all localhost origins for Socket.IO
      if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        callback(null, true);
      } else {
        const allowedOrigins = process.env.FRONTEND_URL 
          ? process.env.FRONTEND_URL.split(',') 
          : [];
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      }
    },
    methods: ["GET", "POST"],
    credentials: true
  }
});

setIO(io);

io.on('connection', (socket) => {
  
  // CRITICAL: Support both string and object payload for join_user_room
  socket.on('join_user_room', (payload: string | { userId: string }) => {
    try {
      const userId = typeof payload === 'string' ? payload : payload?.userId;
      if (userId && typeof userId === 'string' && userId.length > 0) {
        const room = `user_${userId}`;
        socket.join(room);
      }
    } catch (err) {
      // Silent error handling
    }
  });

  socket.on('join_match_room', (fixtureId: number) => {
    if (typeof fixtureId === 'number' && Number.isFinite(fixtureId)) {
      socket.join(`match_${fixtureId}`);
    }
  });

  socket.on('leave_match_room', (fixtureId: number) => {
    socket.leave(`match_${fixtureId}`);
  });

  socket.on('join_option_room', (payload: { fixtureId: number; innings: number; optionKey: string }) => {
    try {
      const { fixtureId, innings, optionKey } = payload || ({} as any);
      if (
        typeof fixtureId === 'number' && Number.isFinite(fixtureId) &&
        typeof innings === 'number' && Number.isFinite(innings) &&
        typeof optionKey === 'string' && optionKey.length > 0
      ) {
        const room = `match:${fixtureId}:${innings}:${optionKey}`;
        socket.join(room);
      }
    } catch {}
  });

  socket.on('leave_option_room', (payload: { fixtureId: number; innings: number; optionKey: string }) => {
    try {
      const { fixtureId, innings, optionKey } = payload || ({} as any);
      const room = `match:${fixtureId}:${innings}:${optionKey}`;
      socket.leave(room);
    } catch {}
  });

  socket.on('leave_user_room', (payload: string | { userId: string }) => {
    try {
      const userId = typeof payload === 'string' ? payload : payload?.userId;
      if (userId) {
        const room = `user_${userId}`;
        socket.leave(room);
      }
    } catch {}
  });

  socket.on('join_matches_feed', () => {
    socket.join('matches_feed');
  });

  socket.on('join_p2p_room', (data: { orderType: string }) => {
    const room = `p2p_${data.orderType}`;
    socket.join(room);
  });

  socket.on('disconnect', () => {
  });
});

app.get('/healthz', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/cricket', cricketRoutes);
app.use('/api/v1/bets', bettingRoutes);
app.use('/api/v1/offers', offerRoutes);
app.use('/api/v1/wallet', walletRoutes);
app.use('/api/v1/settlement', manualSettlementRoutes);
app.use('/api/v1/re-settlement', reSettlementRoutes);
app.use('/api/v1/p2p', p2pRoutes);
app.use('/api/v1/bank', bankStatsRoutes);
app.use('/api/v1/admin', adminStatsRoutes);
app.use('/api/v1/admin/p2p', adminP2PRoutes);
app.use('/api/v1/messages', userMessagesRoutes);
app.use('/api/v1/users', userManagementRoutes);
app.use('/api/v1/admin/wallet', adminWalletRoutes);
app.use('/api/v1/admin/balance', balanceReconciliationRoutes); // Balance reconciliation for fixing discrepancies
// app.use('/api/v1/debug', debugRoutes); // Disabled for production

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

httpServer.listen(PORT, () => {
  startCricketSyncJobs();
  startOfferSettlementProcessor();
  startSettlementMonitoring();
  startRedisCleanup(); // ✅ Redis optimization - cleanup old keys
  matchScheduler.initializeDailySchedule().catch(() => {});
});

export { io };

export default app;
