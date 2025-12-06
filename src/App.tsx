import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { TestSession } from './components/TestSession';
import { SessionSummary } from './components/SessionSummary';
import { useStore } from './store/useStore';

function App() {
  const { currentSession } = useStore();

  return (
    <Layout>
      {!currentSession && <Dashboard />}
      {currentSession && currentSession.isActive && <TestSession />}
      {currentSession && !currentSession.isActive && <SessionSummary />}
    </Layout>
  );
}

export default App;
