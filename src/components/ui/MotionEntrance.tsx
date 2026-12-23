import type { ReactNode } from 'react';

export function MotionEntrance({
  as: Element = 'div',
  children,
  className,
  id,
}: {
  as?: 'main' | 'section' | 'article' | 'div';
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  // CSS evaluates the motion preference without changing the hydrated markup.
  return (
    <Element id={id} className={className} data-motion-entrance="">
      {children}
    </Element>
  );
}
