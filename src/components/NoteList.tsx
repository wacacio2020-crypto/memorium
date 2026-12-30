import { Plus, Search, Star, Paperclip } from 'lucide-react';
import { argbToCss, formatListDate } from '../lib/config';
import {
  ListMode,
  findNotebook,
  type AppSettings,
  type Note,
} from '../types/models';

interface NoteListProps {
  title: string;
  notes: Note[];
  settings: AppSettings;
  selectedId: string | null;
  mode: ListMode;
  onMode: (m: ListMode) => void;
  onSelect: (n: Note) => void;
  onNew: () => void;
  query?: string;
  onQuery?: (q: string) => void;
}

function snippet(text: string): string {
  return text
    .replace(/^(#+ |> |- \[[ x]\] |- )/gm, '')
    .replace(/[*~`]/g, '')
    .replace(/\n/g, ' ')
    .trim();
}

export function NoteList({
  title,
  notes,
  settings,
  selectedId,
  mode,
  onMode,
  onSelect,
  onNew,
  query,
  onQuery,
}: NoteListProps) {
  return (
    <section className="h-full w-full bg-[#0E101E] flex flex-col">
      <div className="px-6 pt-[22px] flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="mem-serif truncate text-[24px] font-bold text-[#F4F6FF] leading-tight">
            {title}
          </h2>
          <p className="mt-1 text-xs text-[#9AA3B8]">{notes.length} notas</p>
        </div>
        {!onQuery && (
          <button
            type="button"
            onClick={onNew}
            title="Nova nota"
            className="w-[52px] h-[34px] rounded-[10px] bg-[#6366F1] hover:bg-[#5558E6] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <Plus size={22} />
          </button>
        )}
      </div>

      {onQuery && (
        <div className="px-5 pt-3.5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7288]"
            />
            <input
              type="text"
              value={query ?? ''}
              onChange={(e) => onQuery(e.target.value)}
              placeholder="Buscar em todas as notas..."
              className="w-full rounded-[10px] bg-[#151827] pl-10 pr-3.5 py-2.5 text-sm text-[#F4F6FF] placeholder-[#6B7288] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            />
          </div>
        </div>
      )}

      <div className="px-5 pt-4 pb-2 flex items-center gap-1.5 flex-wrap">
        <FilterChip
          label="Recentes"
          active={mode === ListMode.Recent}
          onClick={() => onMode(ListMode.Recent)}
        />
        <FilterChip
          label="A–Z"
          active={mode === ListMode.Alpha}
          onClick={() => onMode(ListMode.Alpha)}
        />
        <FilterChip
          label="Favoritas"
          active={mode === ListMode.Favorites}
          onClick={() => onMode(ListMode.Favorites)}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-1 pb-20">
        {notes.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#6B7288]">
            Nenhuma nota aqui.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {notes.map((n) => {
              const active = n.id === selectedId;
              const nb = findNotebook(settings, n.notebook);
              const preview = snippet(n.content);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelect(n)}
                  className={`w-full text-left px-[18px] pt-4 pb-3.5 rounded-[14px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#151827] border-[#3730A3] mem-card-active-shadow'
                      : 'bg-transparent border-transparent hover:bg-[#151827]/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <h3 className="mem-serif flex-1 truncate text-[16px] font-bold text-[#F4F6FF]">
                      {n.title || 'Sem título'}
                    </h3>
                    {n.favorite && (
                      <Star
                        size={15}
                        className="shrink-0 text-[#FBBF24] fill-[#FBBF24]"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-[1.45] text-[#9AA3B8] line-clamp-2">
                    {preview || 'Nota vazia'}
                  </p>
                  <div className="mt-3 flex items-center gap-2.5">
                    <span className="text-[10.5px] text-[#6B7288]">
                      {formatListDate(n.updatedAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[10px] bg-[#1E1B4B]">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: nb ? argbToCss(nb.color) : '#6B7288',
                        }}
                      />
                      <span className="text-[10px] text-[#A5B4FC]">
                        {n.notebook}
                      </span>
                    </span>
                    <span className="flex-1" />
                    {n.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-[#6B7288]">
                        <Paperclip size={12} />
                        {n.attachments.length}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-2xl text-xs transition-colors cursor-pointer ${
        active
          ? 'bg-[#1E1B4B] text-[#6366F1] font-bold'
          : 'bg-transparent text-[#9AA3B8] font-medium hover:text-[#F4F6FF]'
      }`}
    >
      {label}
    </button>
  );
}
