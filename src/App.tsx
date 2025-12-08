import { useEffect } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './router';
import { useStore } from './store/useStore';
import { seedDatabase } from './db/seed';

function App() {
  const { setDbReady, setError } = useStore();

  // Initialize database and seed on app start
  useEffect(() => {
    const initDb = async () => {
      try {
        await seedDatabase();
        setDbReady(true);
      } catch (error) {
        console.error('Failed to initialize database:', error);
        setError(
          error instanceof Error ? error.message : 'Failed to initialize database'
        );
      }
    };

    initDb();
  }, [setDbReady, setError]);

  return <RouterProvider router={router} />;
}

export default App;
