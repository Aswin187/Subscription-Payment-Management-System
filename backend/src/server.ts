import app from './app';
import { initializeDatabase } from './utils/dbInit';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Run schema synchronization and seeding
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
