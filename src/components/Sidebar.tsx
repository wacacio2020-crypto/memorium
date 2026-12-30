import { useState, type ReactNode } from 'react';
import {
  FileText,
  Calendar,
  Star,
  Trash2,
  Plus,
  Hash,
} from 'lucide-react';
import { argbToCss, formatBytes, isToday } from '../lib/config';
import {
  NOTEBOOK_PALETTE,
  Section,
  type AppSettings,
  type Note,
  type Profile,
  type StorageInfo,
} from '../types/models';
import { Avatar } from './Widgets';

interface SidebarProps {
  profile: Profile | null;
  settings: AppSettings;
  storage: StorageInfo | null;
  notes: Note[];
  trashCount: number;
  section: Section;
  notebook: string | null;
  tag: string | null;
  onSection: (s: Section) => void;
  onNotebook: (name: string) => void;
  onTag: (tag: string) => void;
  onAddNotebook: (name: string, color: number) => Promise<void>;
}

export function Sidebar({
  profile,
  settings,
  storage,
  notes,
  trashCount,
  section,
  notebook,
  tag,
  onSection,
  onNotebook,
  onTag,
  onAddNotebook,
}: SidebarProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<number>(NOTEBOOK_PALETTE[0]);

  const tags = Array.from(new Set(notes.flatMap((n) => n.tags))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR')
  );
  const todayCount = notes.filter((n) => isToday(n.updatedAt)).length;
  const favCount = notes.filter((n) => n.favorite).length;

  const ratio =
    storage && storage.limit && storage.limit > 0
      ? Math.min(1, Math.max(0, storage.used / storage.limit))
      : 0;

  async function handleCreateNotebook(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddNotebook(newName, newColor);
    setNewName('');
    setNewColor(NOTEBOOK_PALETTE[0]);
    setDialogOpen(false);
  }

  return (
    <aside className="h-full w-full bg-[#0B0D1A] flex flex-col">
      <div className="flex-1 overflow-y-auto px-4 pt-[18px] pb-4">
        <div className="flex items-center gap-3">
          <Avatar label={profile?.name ?? 'M'} url={profile?.picture} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-[#F4F6FF] text-sm leading-tight">
              {profile?.name ?? 'Espaço local'}
            </p>
            <p className="truncate text-[#9AA3B8] text-[11px] leading-tight mt-0.5">
              {profile?.email ?? 'Somente neste dispositivo'}
            </p>
          </div>
        </div>

        <div className="mt-[26px]">
          <SectionLabel>PRINCIPAL</SectionLabel>
          <SidebarItem
            icon={<FileText size={17} />}
            label="Todas as notas"
            count={notes.length}
            active={section === Section.All && notebook === null && tag === null}
            onClick={() => onSection(Section.All)}
          />
          <SidebarItem
            icon={<Calendar size={17} />}
            label="Hoje"
            count={todayCount}
            active={section === Section.Today}
            onClick={() => onSection(Section.Today)}
          />
          <SidebarItem
            icon={<Star size={17} />}
            label="Favoritas"
            count={favCount}
            active={section === Section.Favorites}
            onClick={() => onSection(Section.Favorites)}
          />
          <SidebarItem
            icon={<Trash2 size={17} />}
            label="Lixeira"
            count={trashCount}
            active={section === Section.Trash}
            onClick={() => onSection(Section.Trash)}
          />
        </div>

        <div className="mt-[26px]">
          <div className="flex items-center justify-between pr-1">
            <SectionLabel>CADERNOS</SectionLabel>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              title="Novo caderno"
              className="mb-2 p-0.5 rounded text-[#9AA3B8] hover:text-[#F4F6FF] hover:bg-[#151827] transition-colors cursor-pointer"
            >
              <Plus size={18} />
            </button>
          </div>
          {settings.notebooks.map((nb) => {
            const active = notebook === nb.name;
            const count = notes.filter((n) => n.notebook === nb.name).length;
            return (
              <button
                key={nb.name}
                type="button"
                onClick={() => onNotebook(nb.name)}
                className={`w-full mb-0.5 h-9 px-2.5 rounded-[9px] flex items-center text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#1E1B4B]' : 'hover:bg-[#151827]/70'
                }`}
              >
                <span
                  className="w-[11px] h-[11px] rounded-[3px] shrink-0"
                  style={{ backgroundColor: argbToCss(nb.color) }}
                />
                <span
                  className={`ml-3.5 flex-1 truncate text-[13.5px] ${
                    active ? 'font-bold text-[#6366F1]' : 'font-medium text-[#C7CBDD]'
                  }`}
                >
                  {nb.name}
                </span>
                <span className={`text-[11px] ${active ? 'text-[#6366F1]' : 'text-[#6B7288]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {tags.length > 0 && (
          <div className="mt-[26px]">
            <SectionLabel>TAGS</SectionLabel>
            {tags.map((t) => {
              const active = tag === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTag(t)}
                  className="w-full py-[7px] px-2 rounded-lg flex items-center gap-2 hover:bg-[#151827]/70 transition-colors cursor-pointer"
                >
                  <Hash size={14} className={active ? 'text-[#6366F1]' : 'text-[#6B7288]'} />
                  <span
                    className={`truncate text-[12.5px] ${
                      active ? 'text-[#6366F1] font-semibold' : 'text-[#9AA3B8]'
                    }`}
                  >
                    {t}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Google Drive storage card */}
      <div className="mx-4 mb-4 p-3.5 rounded-xl bg-[#151827] border border-[#23263A]">
        <p className="font-bold text-[#F4F6FF] text-xs">Google Drive</p>
        <p className="text-[#9AA3B8] text-[11px] mt-1">
          {!profile
            ? 'Entre para ver o armazenamento'
            : !storage
              ? 'Carregando...'
              : storage.limit === null
                ? `${formatBytes(storage.used)} usados`
                : `${formatBytes(storage.used)} de ${formatBytes(storage.limit)}`}
        </p>
        <div className="mt-2.5 h-1.5 rounded bg-[#1E1B4B] overflow-hidden">
          <div
            className="h-full bg-[#6366F1] rounded transition-all duration-300"
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <p className="text-[#6B7288] text-[10px] mt-2">
          Anexos grandes ficam no seu Drive
        </p>
      </div>

      {/* New notebook modal */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDialogOpen(false)}
        >
          <form
            onSubmit={(e) => void handleCreateNotebook(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-2xl bg-[#151827] border border-[#23263A] p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-[#F4F6FF]">Novo caderno</h3>
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome do caderno"
              className="mt-4 w-full rounded-[10px] bg-[#0E101E] px-3.5 py-2.5 text-sm text-[#F4F6FF] placeholder-[#6B7288] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            />
            <div className="mt-4 flex items-center gap-2.5 flex-wrap">
              {NOTEBOOK_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className="w-7 h-7 rounded-full transition-transform cursor-pointer"
                  style={{
                    backgroundColor: argbToCss(c),
                    border: newColor === c ? '2px solid #F4F6FF' : '2px solid transparent',
                  }}
                />
              ))}
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="px-4 py-2 rounded-[10px] text-sm font-medium text-[#A5B4FC] hover:bg-[#1E1B4B]/50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[10px] text-sm font-semibold bg-[#6366F1] text-white hover:bg-[#5558E6] transition-colors cursor-pointer"
              >
                Criar
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="pl-2 mb-2 text-[10px] font-bold tracking-[0.08em] text-[#6B7288] uppercase">
      {children}
    </p>
  );
}

function SidebarItem({
  icon,
  label,
  count,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full mb-0.5 h-[38px] px-2.5 rounded-[9px] flex items-center text-left transition-colors cursor-pointer ${
        active ? 'bg-[#1E1B4B]' : 'hover:bg-[#151827]/70'
      }`}
    >
      <span className={active ? 'text-[#6366F1]' : 'text-[#9AA3B8]'}>{icon}</span>
      <span
        className={`ml-3 flex-1 truncate text-[13.5px] ${
          active ? 'font-bold text-[#6366F1]' : 'font-medium text-[#C7CBDD]'
        }`}
      >
        {label}
      </span>
      {count > 0 && (
        <span className={`text-[11px] ${active ? 'text-[#6366F1]' : 'text-[#6B7288]'}`}>
          {count}
        </span>
      )}
    </button>
  );
}
