import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { RefreshCw } from 'lucide-react';

const THRESHOLD = 72;

export default function PullToRefresh({ onRefresh, children }) {
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const y = useMotionValue(0);
  const opacity = useTransform(y, [0, THRESHOLD], [0, 1]);
  const rotate = useTransform(y, [0, THRESHOLD], [0, 180]);
  const scale = useTransform(y, [0, THRESHOLD], [0.5, 1]);

  const handleTouchStart = (e) => {
    const scrollEl = e.currentTarget.querySelector('[data-scroll]');
    const atTop = scrollEl ? scrollEl.scrollTop === 0 : true;
    if (atTop) startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (startY.current === null || refreshing) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta < 0) return;
    y.set(Math.min(delta * 0.45, THRESHOLD + 20));
  };

  const handleTouchEnd = async () => {
    if (startY.current === null) return;
    startY.current = null;

    if (y.get() >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      animate(y, THRESHOLD * 0.7, { duration: 0.15 });
      await onRefresh();
      setRefreshing(false);
    }
    animate(y, 0, { duration: 0.3, ease: 'easeOut' });
  };

  return (
    <div
      className="relative overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Indicator */}
      <motion.div
        style={{ y: useTransform(y, (v) => v - 48), opacity, scale }}
        className="absolute top-0 left-0 right-0 flex justify-center items-center z-10 pointer-events-none"
      >
        <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
          <motion.div style={{ rotate }}>
            <RefreshCw className={`w-4 h-4 text-primary ${refreshing ? 'animate-spin' : ''}`} />
          </motion.div>
        </div>
      </motion.div>

      {/* Content */}
      <motion.div style={{ y }}>
        {children}
      </motion.div>
    </div>
  );
}