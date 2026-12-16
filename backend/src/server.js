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

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();