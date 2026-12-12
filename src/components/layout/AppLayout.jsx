import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, matchPath, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import BottomNav from './BottomNav';
import InactivityRedirect from './InactivityRedirect';
import RemotoListener from '@/components/soundboard/RemotoListener';

import { useDespacho } from '@/lib/DespachoContext';
import { useWakeLock } from '@/hooks/useWakeLock';

// Tab roots — each tab maintains its own render slot
const TAB_ROOTS = ['/', '/condutor', '/equipagem', '/chamados', '/cadastros', '/perfil'];

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

const pageTransition = { duration: 0.18, ease: 'easeOut' };

const NO_NAV_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

function isTabRoot(pathname) {
  return TAB_ROOTS.some((r) => matchPath({ path: r, end: true }, pathname));
}

export default function AppLayout() {
  const { user } = useDespacho();
  useWakeLock();
  const location = useLocation();
  const showNav = !NO_NAV_PATHS.includes(location.pathname);

  // Track which tab root is active so we can animate only tab switches
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [animKey, setAnimKey] = useState(location.pathname);

  useEffect(() => {
    // Only animate when switching to a tab root (not sub-pages within a tab)
    if (isTabRoot(location.pathname) && location.pathname !== prevPath) {
      setAnimKey(location.pathname);
    }
    setPrevPath(location.pathname);
  }, [location.pathname]);

  // Supervisor puro: só pode acessar /supervisor
  const isSupervisorPuro = user && user.is_supervisor && user.role !== 'admin';
  if (isSupervisorPuro && location.pathname !== '/supervisor') {
    return <Navigate to="/supervisor" replace />;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <RemotoListener userEmail={user?.email} />
      <AnimatePresence mode="wait">
        <motion.div
          key={animKey}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={pageTransition}
          className={showNav ? 'flex-1 pb-20' : 'flex-1'}
        >
          <InactivityRedirect />
          <Outlet />
        </motion.div>
      </AnimatePresence>
      {showNav && <BottomNav />}
    </div>
  );
}