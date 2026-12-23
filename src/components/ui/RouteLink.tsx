'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type ComponentProps } from 'react';

type Navigation = {
  finish: () => void;
  transition: ViewTransition;
};
let pending: Navigation | undefined;
let current: ViewTransition | undefined;

function reduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// App Router commits asynchronously. Release the old snapshot on commit,
// never on a fixed navigation delay. Let slow routes fall back to an entrance.
export function RouteMotion() {
  const path = usePathname();
  const previous = useRef(path);
  useLayoutEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    document.documentElement.dataset.navigated = 'true';
    const navigation = pending;
    if (navigation) {
      const loading = () =>
        document.querySelector(
          '[data-route-loading],.s2-loading:not([role="alert"])',
        );
      if (!loading()) {
        navigation.finish();
        return;
      }
      const observer = new MutationObserver(() => {
        if (!loading()) {
          observer.disconnect();
          navigation.finish();
        }
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-route-loading', 'class'],
      });
      navigation.transition.finished.then(() => observer.disconnect());
      return () => observer.disconnect();
    }
    if (reduced() || path.startsWith('/overlay/')) return;
    const main = document.querySelector('main, .clay .ck-hero');
    main?.animate?.([{ opacity: 0.48 }, { opacity: 1 }], {
      duration: 220,
      easing: 'ease-out',
    });
  }, [path]);
  return null;
}

export default function RouteLink(props: ComponentProps<typeof Link>) {
  const router = useRouter();
  const path = usePathname();
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        const { href, scroll, replace } = props;
        if (props.onNavigate) return props.onNavigate(event);
        if (
          !document.startViewTransition ||
          reduced() ||
          typeof href !== 'string' ||
          !href.startsWith('/') ||
          href.startsWith('//') ||
          href.startsWith('/overlay/') ||
          href.split(/[?#]/)[0] === path
        )
          return;
        event.preventDefault();
        pending?.finish();
        current?.skipTransition();
        const root = document.documentElement;
        root.dataset.routeFade = 'true';
        root.dataset.navigated = 'true';
        let resolve!: () => void;
        const committed = new Promise<void>((done) => {
          resolve = done;
        });
        const transition = document.startViewTransition(() => {
          if (current !== transition) return;
          if (replace) router.replace(href, { scroll });
          else router.push(href, { scroll });
          return committed;
        });
        current = transition;
        const timer = window.setTimeout(
          () => {
            if (pending?.transition === transition) {
              transition.skipTransition();
              pending.finish();
            }
          },
          process.env.NODE_ENV === 'development' ? 2400 : 850,
        );
        pending = {
          transition,
          finish: () => {
            window.clearTimeout(timer);
            resolve();
            if (pending?.transition === transition) pending = undefined;
          },
        };
        transition.finished.finally(() => {
          if (pending?.transition === transition) pending.finish();
          if (current === transition) {
            current = undefined;
            delete root.dataset.routeFade;
          }
        });
      }}
    />
  );
}
