require('dotenv').config();
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { getJwtSecret } = require('./middleware/auth');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    getJwtSecret();
    await connectDB();
    console.log('Connected to MongoDB');
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
