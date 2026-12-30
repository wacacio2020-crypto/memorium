import { useCallback, useEffect, useState } from 'react';
import { Delete } from 'lucide-react';

interface PinPadProps {
  title: string;
  subtitle: string;
  length?: number;
  onSubmit: (pin: string) => Promise<string | null>;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function PinPad({ title, subtitle, length = 6, onSubmit }: PinPadProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const addDigit = useCallback(
    async (digit: string) => {
      if (busy || pin.length >= length) return;
      const next = pin + digit;
      setPin(next);
      setError(null);
      if (next.length === length) {
        setBusy(true);
        const err = await onSubmit(next);
        setBusy(false);
        setError(err);
        setPin('');
      }
    },
    [busy, length, onSubmit, pin]
  );

  const backspace = useCallback(() => {
    if (busy || pin.length === 0) return;
    setPin((prev) => prev.slice(0, -1));
  }, [busy, pin.length]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (/^[0-9]$/.test(e.key)) {
        void addDigit(e.key);
      } else if (e.key === 'Backspace') {
        backspace();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addDigit, backspace]);

  return (
    <div className="flex flex-col items-center select-none">
      <h2 className="mem-serif text-[26px] font-bold text-[#F4F6FF] text-center">
        {title}
      </h2>
      <p className="mt-2 text-[13px] text-[#9AA3B8] text-center">{subtitle}</p>

      <div className="mt-7 flex items-center justify-center gap-3.5">
        {Array.from({ length }).map((_, i) => {
          const filled = i < pin.length;
          return (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-colors duration-150 ${
                filled
                  ? 'bg-[#6366F1] border-[#6366F1]'
                  : 'bg-transparent border-[#3730A3]'
              }`}
            />
          );
        })}
      </div>

      <div className="h-9 flex items-center justify-center">
        <span className="text-xs text-[#F87171]">{error ?? ''}</span>
      </div>

      <div className="flex flex-col items-center">
        {ROWS.map((row) => (
          <div key={row.join('')} className="flex items-center">
            {row.map((d) => (
              <div key={d} className="w-[88px] h-[72px] flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => void addDigit(d)}
                  className="w-[62px] h-[62px] rounded-full bg-[#1E1B4B] hover:bg-[#3730A3] active:scale-95 text-[24px] font-medium text-[#F4F6FF] flex items-center justify-center transition-all cursor-pointer"
                >
                  {d}
                </button>
              </div>
            ))}
          </div>
        ))}
        <div className="flex items-center">
          <div className="w-[88px] h-[72px]" />
          <div className="w-[88px] h-[72px] flex items-center justify-center">
            <button
              type="button"
              onClick={() => void addDigit('0')}
              className="w-[62px] h-[62px] rounded-full bg-[#1E1B4B] hover:bg-[#3730A3] active:scale-95 text-[24px] font-medium text-[#F4F6FF] flex items-center justify-center transition-all cursor-pointer"
            >
              0
            </button>
          </div>
          <div className="w-[88px] h-[72px] flex items-center justify-center">
            <button
              type="button"
              onClick={backspace}
              title="Apagar"
              className="w-[62px] h-[62px] rounded-full text-[#6366F1] hover:bg-[#1E1B4B]/50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Delete size={26} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
