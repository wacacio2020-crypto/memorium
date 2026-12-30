import { useEffect, useRef, type ReactNode } from 'react';
import type { LockService } from '../services/lockService';
import { PinPad } from './PinPad';

interface LockGateProps {
  lock: LockService;
  locked: boolean;
  children: ReactNode;
}

export function LockGate({ lock, locked, children }: LockGateProps) {
  const leftAtRef = useRef<number | null>(null);

  useEffect(() => {
    function handleVisibility() {
      if (!lock.enabled) return;
      if (document.hidden) {
        leftAtRef.current ??= Date.now();
      } else if (leftAtRef.current !== null) {
        const elapsedSec = (Date.now() - leftAtRef.current) / 1000;
        leftAtRef.current = null;
        if (elapsedSec >= lock.lockAfterSeconds) {
          lock.lockNow();
        }
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [lock]);

  return (
    <div className="relative w-full h-full">
      {children}
      {locked && (
        <div className="fixed inset-0 z-50 bg-[#070A18] flex items-center justify-center p-6 overflow-y-auto">
          <div className="flex flex-col items-center">
            <img
              src="/icon.png"
              alt="Memorium"
              width={72}
              height={72}
              className="rounded-[18px] mb-5"
            />
            <PinPad
              title="Memorium bloqueado"
              subtitle="Digite seu PIN para continuar"
              onSubmit={(pin) => lock.tryUnlock(pin)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
