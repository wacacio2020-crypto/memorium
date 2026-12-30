import { type ReactNode } from 'react';
import { Check } from 'lucide-react';

interface MarkdownViewProps {
  text: string;
  onToggle: (lineIndex: number) => void;
}

const INLINE_RE = /(\*\*(.+?)\*\*|~~(.+?)~~|\*(.+?)\*|`(.+?)`)/g;

function renderInline(line: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let matchIndex = 0;
  INLINE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INLINE_RE.exec(line)) !== null) {
    if (m.index > last) {
      out.push(line.slice(last, m.index));
    }
    const key = `${keyPrefix}-${matchIndex++}`;
    if (m[2] !== undefined) {
      out.push(
        <strong key={key} className="font-bold text-[#F4F6FF]">
          {m[2]}
        </strong>
      );
    } else if (m[3] !== undefined) {
      out.push(
        <span key={key} className="line-through">
          {m[3]}
        </span>
      );
    } else if (m[4] !== undefined) {
      out.push(
        <em key={key} className="italic">
          {m[4]}
        </em>
      );
    } else if (m[5] !== undefined) {
      out.push(
        <code
          key={key}
          className="font-mono px-1 py-0.5 rounded bg-[#1E1B4B] text-[#A5B4FC] text-[0.92em]"
        >
          {m[5]}
        </code>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) {
    out.push(line.slice(last));
  }
  return out;
}

export function MarkdownView({ text, onToggle }: MarkdownViewProps) {
  const lines = text.split('\n');

  return (
    <div className="flex flex-col items-start w-full">
      {lines.map((line, i) => {
        if (line.trim() === '') {
          return <div key={i} className="h-3" />;
        }
        if (line.startsWith('## ')) {
          return (
            <h2
              key={i}
              className="mem-serif pt-2 pb-0.5 text-[20px] font-bold text-[#F4F6FF] leading-[1.4]"
            >
              {renderInline(line.slice(3), `l${i}`)}
            </h2>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h1
              key={i}
              className="mem-serif pt-2.5 pb-1 text-[26px] font-bold text-[#F4F6FF] leading-[1.35]"
            >
              {renderInline(line.slice(2), `l${i}`)}
            </h1>
          );
        }
        if (line.startsWith('- [ ] ') || line.startsWith('- [x] ')) {
          const done = line.startsWith('- [x] ');
          return (
            <button
              key={i}
              type="button"
              onClick={() => onToggle(i)}
              className="w-full py-1 flex items-center gap-3 text-left cursor-pointer group"
            >
              <span
                className={`w-[18px] h-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                  done
                    ? 'bg-[#6366F1] border-[#6366F1]'
                    : 'bg-[#151827] border-[#6B7288] group-hover:border-[#6366F1]'
                }`}
              >
                {done && <Check size={12} className="text-white" strokeWidth={3} />}
              </span>
              <span
                className={`flex-1 text-[15px] leading-[1.7] ${
                  done ? 'text-[#9AA3B8] line-through' : 'text-[#C7CBDD]'
                }`}
              >
                {renderInline(line.slice(6), `l${i}`)}
              </span>
            </button>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <div key={i} className="w-full py-0.5 flex items-start">
              <span className="mt-[11px] mr-3 ml-1 w-1.5 h-1.5 rounded-full bg-[#6366F1] shrink-0" />
              <p className="flex-1 text-[15px] leading-[1.7] text-[#C7CBDD]">
                {renderInline(line.slice(2), `l${i}`)}
              </p>
            </div>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="w-full my-1.5 p-4 bg-[#1E1B4B] border-l-4 border-[#6366F1] rounded-r-[10px] text-[15px] leading-[1.7] text-[#C7CBDD]"
            >
              {renderInline(line.slice(2), `l${i}`)}
            </blockquote>
          );
        }
        if (line.trim() === '---') {
          return <hr key={i} className="w-full my-3 border-t border-[#23263A]" />;
        }
        return (
          <p key={i} className="text-[15px] leading-[1.7] text-[#C7CBDD]">
            {renderInline(line, `l${i}`)}
          </p>
        );
      })}
    </div>
  );
}
