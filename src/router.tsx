import {
  createRouter,
  createRootRoute,
  createRoute,
  Outlet,
  Link,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { TestSession } from './components/TestSession';
import { SessionSummary } from './components/SessionSummary';
import { AdminDashboard } from './components/AdminDashboard';
import { HelpPage } from './components/HelpPage';
import { useStore } from './store/useStore';

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 10 },
  enter: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

const pageTransition = {
  type: 'tween' as const,
  ease: [0.4, 0, 0.2, 1] as const,
  duration: 0.2,
};

// Animated page wrapper
const PageWrapper = ({ children }: { children: React.ReactNode }) => {
  const routerState = useRouterState();
  const key = routerState.location.pathname;
  
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={key}
        initial="initial"
        animate="enter"
        exit="exit"
        variants={pageVariants}
        transition={pageTransition}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

// Root layout component
const RootComponent = () => {
  return (
    <Layout>
      <PageWrapper>
        <Outlet />
      </PageWrapper>
    </Layout>
  );
};

// Root route
const rootRoute = createRootRoute({
  component: RootComponent,
});

// Home/Dashboard route
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => {
    const { currentSession } = useStore();

    // If there's an active session, redirect to test
    if (currentSession?.isActive) {
      return <TestSession />;
    }

    // If session completed, show summary
    if (currentSession && !currentSession.isActive) {
      return <SessionSummary />;
    }

    return <Dashboard />;
  },
});

// Admin routes
const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin',
  component: () => <AdminDashboard initialTab="stats" />,
});

const adminStatsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/stats',
  component: () => <AdminDashboard initialTab="stats" />,
});

const adminQuestionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/questions',
  component: () => <AdminDashboard initialTab="questions" />,
});

const adminHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/history',
  component: () => <AdminDashboard initialTab="history" />,
});

// Review a specific test result
const reviewTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/history/$testId',
  component: () => {
    const { testId } = reviewTestRoute.useParams();
    return <AdminDashboard initialTab="history" reviewTestId={testId} />;
  },
});

const helpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/help',
  component: HelpPage,
});

// Route tree
const routeTree = rootRoute.addChildren([
  indexRoute,
  adminRoute,
  adminStatsRoute,
  adminQuestionsRoute,
  adminHistoryRoute,
  reviewTestRoute,
  helpRoute,
]);

// Create the router
export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

// Type registration for TypeScript
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// Export navigation hook
export { useNavigate, Link };
