import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Menu,
  Search,
  CloudOff,
  CloudCheck,
  RefreshCw,
  AlertCircle,
  Plus,
  ArrowLeft,
  X,
} from 'lucide-react';
import { isToday } from './lib/config';
import { AppController } from './state/appController';
import { ListMode, Section, SyncState, type Note } from './types/models';
import { EditorPane } from './components/EditorPane';
import { LockGate } from './components/LockGate';
import { NoteList } from './components/NoteList';
import { SettingsPage } from './components/SettingsPage';
import { Sidebar } from './components/Sidebar';
import { AppLogo, Avatar } from './components/Widgets';

function useWindowWidth(): number {
  const [w, setW] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  useEffect(() => {
    const onResize = () => setW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return w;
}

export function App() {
  const controller = useMemo(() => new AppController(), []);
  const [, setTick] = useState(0);
  const [notes, setNotes] = useState<Note[]>([]);
  const [section, setSection] = useState<Section>(Section.All);
  const [mode, setMode] = useState<ListMode>(ListMode.Recent);
  const [notebook, setNotebook] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const accountRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const width = useWindowWidth();

  const full = width >= 1100;
  const twoPane = width >= 720;
  const narrow = width < 520;

  useEffect(() => {
    const unsubCtrl = controller.subscribe(() => setTick((n) => n + 1));
    const unsubLock = controller.lock.subscribe(() => setTick((n) => n + 1));
    let unsubNotes: (() => void) | undefined;

    void controller.init().then(() => {
      unsubNotes = controller.repo.onNotesChange((list) => setNotes(list));
    });

    return () => {
      unsubCtrl();
      unsubLock();
      unsubNotes?.();
      controller.dispose();
    };
  }, [controller]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [accountMenuOpen]);

  function notify(message: string) {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }

  const liveNotes = useMemo(() => notes.filter((n) => !n.deleted), [notes]);
  const trashCount = useMemo(() => notes.filter((n) => n.deleted).length, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = notes.filter((n) => {
      if (section === Section.Trash) return n.deleted;
      if (n.deleted) return false;
      if (section === Section.Favorites && !n.favorite) return false;
      if (mode === ListMode.Favorites && !n.favorite) return false;
      if (section === Section.Today && !isToday(n.updatedAt)) return false;
      if (notebook !== null && n.notebook !== notebook) return false;
      if (tag !== null && !n.tags.includes(tag)) return false;
      if (
        q &&
        !`${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (mode === ListMode.Alpha) {
      out.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
    }
    return out;
  }, [notes, section, mode, notebook, tag, query]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const listTitle = useMemo(() => {
    if (notebook !== null) return notebook;
    if (tag !== null) return `# ${tag}`;
    switch (section) {
      case Section.All:
        return 'Todas as notas';
      case Section.Today:
        return 'Hoje';
      case Section.Favorites:
        return 'Favoritas';
      case Section.Trash:
        return 'Lixeira';
    }
  }, [notebook, tag, section]);

  async function handleNewNote(openMobile: boolean) {
    const nb =
      notebook ??
      (controller.settings.notebooks[0]?.name || 'Ideias');
    const note = await controller.createNote(nb);
    setSelectedId(note.id);
    if (section === Section.Trash) setSection(Section.All);
    if (openMobile) setMobileEditorOpen(true);
  }

  async function handleSignIn() {
    try {
      await controller.signIn();
    } catch (e) {
      notify(
        `Não foi possível entrar: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }

  if (!controller.ready) {
    return (
      <div className="h-full w-full bg-[#070A18] flex items-center justify-center">
        <RefreshCw size={28} className="text-[#6366F1] animate-spin" />
      </div>
    );
  }

  const sidebarElement = (
    <Sidebar
      profile={controller.profile}
      settings={controller.settings}
      storage={controller.storage}
      notes={liveNotes}
      trashCount={trashCount}
      section={section}
      notebook={notebook}
      tag={tag}
      onSection={(s) => {
        setSection(s);
        setNotebook(null);
        setTag(null);
        setDrawerOpen(false);
      }}
      onNotebook={(b) => {
        setSection(Section.All);
        setTag(null);
        setNotebook(b);
        setDrawerOpen(false);
      }}
      onTag={(t) => {
        setSection(Section.All);
        setNotebook(null);
        setTag(t);
        setDrawerOpen(false);
      }}
      onAddNotebook={(name, color) => controller.addNotebook(name, color)}
    />
  );

  const listElement = (
    <NoteList
      title={listTitle}
      notes={filteredNotes}
      settings={controller.settings}
      selectedId={selectedId}
      mode={mode}
      onMode={setMode}
      onNew={() => void handleNewNote(!twoPane)}
      query={twoPane ? undefined : query}
      onQuery={twoPane ? undefined : setQuery}
      onSelect={(n) => {
        setSelectedId(n.id);
        if (!twoPane) setMobileEditorOpen(true);
      }}
    />
  );

  const editorElement = selectedNote ? (
    <EditorPane
      key={selectedNote.id}
      controller={controller}
      note={selectedNote}
      onNotify={notify}
    />
  ) : (
    <div className="h-full w-full bg-[#070A18] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <AppLogo size={64} />
      <p className="mem-serif text-[18px] text-[#9AA3B8]">
        Selecione ou crie uma nota
      </p>
    </div>
  );

  return (
    <LockGate lock={controller.lock} locked={controller.lock.locked}>
      <div className="h-full w-full flex flex-col bg-[#070A18]">
        {/* Top bar */}
        <header className="h-16 px-4 flex items-center gap-2 border-b border-[#23263A] shrink-0">
          {!full && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              title="Menu"
              className="p-2 rounded-full text-[#C7CBDD] hover:bg-[#151827] transition-colors cursor-pointer"
            >
              <Menu size={22} />
            </button>
          )}
          <AppLogo size={34} />
          <span className="mem-serif ml-1 text-[21px] font-bold text-[#F4F6FF]">
            Memorium
          </span>

          {twoPane ? (
            <div className="ml-10 flex-1 flex items-center">
              <div className="relative w-full max-w-[440px]">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7288]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar em todas as notas..."
                  className="w-full rounded-[10px] bg-[#151827] pl-10 pr-3.5 py-2 text-sm text-[#F4F6FF] placeholder-[#6B7288] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Sync chip */}
          <SyncChip
            state={controller.sync}
            error={controller.syncError}
            narrow={narrow}
            onSignIn={() => void handleSignIn()}
            onSync={() => void controller.syncNow()}
          />

          {/* Account dropdown */}
          <div className="relative ml-1" ref={accountRef}>
            <button
              type="button"
              title="Conta"
              onClick={() => setAccountMenuOpen((v) => !v)}
              className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#6366F1]/60 cursor-pointer"
            >
              <Avatar
                label={controller.profile?.name ?? 'M'}
                url={controller.profile?.picture}
                size={36}
              />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 top-full mt-2 z-30 min-w-[190px] rounded-xl bg-[#151827] border border-[#23263A] shadow-2xl py-1">
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[#F4F6FF] hover:bg-[#1E1B4B]/60 cursor-pointer"
                >
                  Configurações
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    void controller.syncNow();
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-[#F4F6FF] hover:bg-[#1E1B4B]/60 cursor-pointer"
                >
                  Sincronizar agora
                </button>
                {controller.lock.enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      controller.lock.lockNow();
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#F4F6FF] hover:bg-[#1E1B4B]/60 cursor-pointer"
                  >
                    Bloquear agora
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Main 3-pane workspace */}
        <main className="flex-1 min-h-0 flex">
          {full && (
            <div className="w-[280px] shrink-0 border-r border-[#23263A] min-h-0">
              {sidebarElement}
            </div>
          )}
          {twoPane ? (
            <>
              <div className="w-[400px] shrink-0 border-r border-[#23263A] min-h-0">
                {listElement}
              </div>
              <div className="flex-1 min-w-0 min-h-0">{editorElement}</div>
            </>
          ) : (
            <div className="flex-1 min-w-0 min-h-0">{listElement}</div>
          )}
        </main>

        {/* Mobile FAB */}
        {!twoPane && !mobileEditorOpen && (
          <button
            type="button"
            onClick={() => void handleNewNote(true)}
            title="Nova nota"
            className="fixed right-5 bottom-5 z-20 w-14 h-14 rounded-2xl bg-[#6366F1] hover:bg-[#5558E6] text-white shadow-lg shadow-[#6366F1]/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus size={28} />
          </button>
        )}

        {/* Drawer sidebar (< 1100px) */}
        {!full && drawerOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 flex"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="w-[300px] max-w-[85vw] h-full bg-[#0B0D1A] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarElement}
            </div>
          </div>
        )}

        {/* Mobile editor overlay (< 720px) */}
        {!twoPane && mobileEditorOpen && selectedNote && (
          <div className="fixed inset-0 z-30 bg-[#070A18] flex flex-col">
            <div className="h-12 px-2 flex items-center border-b border-[#23263A] shrink-0">
              <button
                type="button"
                onClick={() => setMobileEditorOpen(false)}
                className="p-2 rounded-full text-[#F4F6FF] hover:bg-[#151827] cursor-pointer"
              >
                <ArrowLeft size={20} />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <EditorPane
                key={selectedNote.id}
                controller={controller}
                note={selectedNote}
                onNotify={notify}
              />
            </div>
          </div>
        )}

        {/* Settings page */}
        {settingsOpen && (
          <SettingsPage
            controller={controller}
            onClose={() => setSettingsOpen(false)}
            onNotify={notify}
          />
        )}

        {/* Toast / Snackbar */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-3 rounded-xl bg-[#151827] border border-[#3730A3] text-sm text-[#F4F6FF] shadow-2xl flex items-center gap-3">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[#9AA3B8] hover:text-[#F4F6FF] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </LockGate>
  );
}

function SyncChip({
  state,
  error,
  narrow,
  onSignIn,
  onSync,
}: {
  state: SyncState;
  error: string | null;
  narrow: boolean;
  onSignIn: () => void;
  onSync: () => void;
}) {
  let label = 'Entrar para sincronizar';
  let color = '#6366F1';
  let Icon = CloudOff;
  let onClick: (() => void) | undefined = onSignIn;

  switch (state) {
    case SyncState.SignedOut:
      label = 'Entrar para sincronizar';
      color = '#6366F1';
      Icon = CloudOff;
      onClick = onSignIn;
      break;
    case SyncState.Syncing:
      label = 'Sincronizando...';
      color = '#9AA3B8';
      Icon = RefreshCw;
      onClick = undefined;
      break;
    case SyncState.Synced:
      label = 'Tudo sincronizado';
      color = '#34D399';
      Icon = CloudCheck;
      onClick = onSync;
      break;
    case SyncState.NeedsLogin:
      label = 'Reconectar';
      color = '#F87171';
      Icon = CloudOff;
      onClick = onSignIn;
      break;
    case SyncState.Error:
      label = 'Erro ao sincronizar';
      color = '#F87171';
      Icon = AlertCircle;
      onClick = onSync;
      break;
  }

  return (
    <button
      type="button"
      title={error ?? label}
      onClick={onClick}
      className="px-2.5 py-2 rounded-[18px] hover:bg-[#151827] transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
      style={{ color }}
    >
      <Icon
        size={17}
        className={state === SyncState.Syncing ? 'animate-spin' : undefined}
      />
      {!narrow && <span className="text-[12.5px] font-semibold">{label}</span>}
    </button>
  );
}

export default App;
