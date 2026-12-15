import express from 'express';
import itemRoutes from './routes/itemRoutes.js';
import borrowRoutes from './routes/borrowRoutes.js';
import userRoutes from './routes/userRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import wantedRoutes from './routes/wantedRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import authenticate from './middleware/authMiddleware.js';
import { errorMiddleware, fail } from './middleware/errorMiddleware.js';
import { validateId } from './middleware/validateMiddleware.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'BorrowHub API is running' });
});

app.use('/api/auth', authRoutes);
const api = express.Router();
api.use(authenticate);
api.param('id', validateId);
api.param('offerId', validateId);
itemRoutes(api);
borrowRoutes(api);
userRoutes(api);
dashboardRoutes(api);
wantedRoutes(api);
reviewRoutes(api);
app.use('/api', api);
app.use(() => fail(404, 'Route not found'));
app.use(errorMiddleware);

export default app;
