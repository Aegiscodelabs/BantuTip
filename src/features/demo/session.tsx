'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import type { DemoRole } from './data';
import { sprint2 } from '@/lib/integrations/sprint2-client';

const storageKey = 'bantutip.demo.v1';
const eventName = 'bantutip-demo-session';
type Session = DemoRole | 'guest' | 'loading';
const SessionContext = createContext<Session>('loading');

function read(): Session {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (value?.version === 1 && (value.role === 'supporter' || value.role === 'streamer')) return value.role;
  } catch {}
  return 'guest';
}

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener('pageshow', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener('pageshow', callback);
    window.removeEventListener('storage', callback);
  };
}

export function setDemoRole(role?: DemoRole, notify = true) {
  if (role !== 'streamer') sprint2.signOut();
  if (role) sessionStorage.setItem(storageKey, JSON.stringify({ version: 1, role }));
  else sessionStorage.removeItem(storageKey);
  if (notify) window.dispatchEvent(new Event(eventName));
}

export function DemoSession({ children }: { children: React.ReactNode }) {
  const session = useSyncExternalStore(subscribe, read, (): Session => 'loading');
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export const useDemoRole = () => useContext(SessionContext);
