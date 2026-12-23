'use client';

import { motion } from 'framer-motion';
import { useMotionSafe } from '@/lib/motion';

const elements = { main: motion.main, section: motion.section, article: motion.article, div: motion.div };

export function MotionEntrance({
  as = 'div',
  children,
  className,
  id,
  onScroll = false,
}: {
  as?: keyof typeof elements;
  children: React.ReactNode;
  className?: string;
  id?: string;
  onScroll?: boolean;
}) {
  const { shouldReduce } = useMotionSafe();
  const Element = elements[as];
  const resting = { opacity: 1, y: 0 };

  return (
    <Element
      id={id}
      className={className}
      initial={shouldReduce ? false : { opacity: 0.84, y: 8 }}
      animate={onScroll ? undefined : resting}
      whileInView={onScroll ? resting : undefined}
      viewport={onScroll ? { once: true, amount: 0.18 } : undefined}
      transition={{ duration: shouldReduce ? 0 : 0.24, ease: 'easeOut' }}
    >
      {children}
    </Element>
  );
}
