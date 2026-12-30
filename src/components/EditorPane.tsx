import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Star,
  Trash2,
  RotateCcw,
  List,
  CheckSquare,
  Quote,
  Code,
  Paperclip,
  CheckCircle2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  argbToCss,
  formatBytes,
  formatEditorDate,
  formatTime,
} from '../lib/config';
import type { AppController } from '../state/appController';
import {
  findNotebook,
  patchNote,
  type Attachment,
  type Note,
} from '../types/models';
import { MarkdownView } from './MarkdownView';
import { Avatar } from './Widgets';

interface EditorPaneProps {
  controller: AppController;
  note: Note;
  onNotify: (message: string) => void;
}

export function EditorPane({ controller, note, onNotify }: EditorPaneProps) {
  const [current, setCurrent] = useState<Note>(note);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [saved, setSaved] = useState(true);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [notebookMenuOpen, setNotebookMenuOpen] = useState(false);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');

  const debounceRef = useRef<number | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const latestRef = useRef({ current, title, content, saved });

  latestRef.current = { current, title, content, saved };

  // Sync incoming remote updates when clean
  useEffect(() => {
    if (
      note.id === current.id &&
      saved &&
      Date.parse(note.updatedAt) > Date.parse(current.updatedAt)
    ) {
      setCurrent(note);
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note, current.id, current.updatedAt, saved]);

  // Auto-resize title & content textareas
  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.style.height = 'auto';
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
  }, [title]);

  useEffect(() => {
    if (contentRef.current && !preview) {
      contentRef.current.style.height = 'auto';
      contentRef.current.style.height = `${Math.max(260, contentRef.current.scrollHeight)}px`;
    }
  }, [content, preview]);

  // Close notebook dropdown on outside click
  useEffect(() => {
    if (!notebookMenuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setNotebookMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notebookMenuOpen]);

  // Flush pending edits on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      const { saved: isSaved, current: c, title: t, content: body } = latestRef.current;
      if (!isSaved) {
        const updated = patchNote(c, { title: t, content: body });
        void controller.repo.update(updated);
      }
    };
  }, [controller]);

  function scheduleSave(nextTitle: string, nextContent: string) {
    setSaved(false);
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void flush(nextTitle, nextContent);
    }, 600);
  }

  async function flush(overrideTitle?: string, overrideContent?: string) {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    const next = patchNote(latestRef.current.current, {
      title: overrideTitle ?? latestRef.current.title,
      content: overrideContent ?? latestRef.current.content,
    });
    setCurrent(next);
    await controller.repo.update(next);
    setSaved(true);
  }

  async function applyPatch(patch: Partial<Omit<Note, 'id' | 'createdAt'>>) {
    const base = {
      ...latestRef.current.current,
      title: latestRef.current.title,
      content: latestRef.current.content,
    };
    const next = patchNote(base, patch);
    setCurrent(next);
    await controller.repo.update(next);
    setSaved(true);
  }

  function wrapSelection(left: string, right = left) {
    if (preview) return;
    const el = contentRef.current;
    const start = el ? el.selectionStart : content.length;
    const end = el ? el.selectionEnd : content.length;
    const selected = content.slice(start, end);
    const updated =
      content.slice(0, start) + left + selected + right + content.slice(end);
    setContent(updated);
    scheduleSave(title, updated);
    requestAnimationFrame(() => {
      if (contentRef.current) {
        contentRef.current.focus();
        contentRef.current.setSelectionRange(
          start + left.length,
          start + left.length + selected.length
        );
      }
    });
  }

  function prefixLine(prefix: string) {
    if (preview) return;
    const el = contentRef.current;
    const pos = el ? el.selectionStart : content.length;
    const lineStart = pos <= 0 ? 0 : content.lastIndexOf('\n', pos - 1) + 1;
    const updated =
      content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(updated);
    scheduleSave(title, updated);
    requestAnimationFrame(() => {
      if (contentRef.current) {
        contentRef.current.focus();
        const cursor = pos + prefix.length;
        contentRef.current.setSelectionRange(cursor, cursor);
      }
    });
  }

  function handleToggleLine(lineIndex: number) {
    const lines = content.split('\n');
    if (lines[lineIndex]?.startsWith('- [ ] ')) {
      lines[lineIndex] = `- [x] ${lines[lineIndex].slice(6)}`;
    } else if (lines[lineIndex]?.startsWith('- [x] ')) {
      lines[lineIndex] = `- [ ] ${lines[lineIndex].slice(6)}`;
    }
    const updated = lines.join('\n');
    setContent(updated);
    scheduleSave(title, updated);
  }

  function handleAttachClick() {
    if (!controller.attachments) {
      onNotify('Entre com o Google para anexar arquivos ao Drive.');
      return;
    }
    fileInputRef.current?.click();
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !controller.attachments) return;
    setUploading(file.name);
    setProgress(0);
    try {
      const att = await controller.attachments.upload(file, (p) => setProgress(p));
      await applyPatch({ attachments: [...latestRef.current.current.attachments, att] });
    } catch (err) {
      onNotify(`Falha no envio: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploading(null);
      setProgress(0);
    }
  }

  async function handleRemoveAttachment(a: Attachment) {
    await controller.attachments?.delete(a.id);
    await applyPatch({
      attachments: current.attachments.filter((x) => x.id !== a.id),
    });
  }

  async function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    const t = tagDraft.trim().toLowerCase();
    setTagDraft('');
    setTagDialogOpen(false);
    if (!t || current.tags.includes(t)) return;
    await applyPatch({ tags: [...current.tags, t] });
  }

  const trimmed = content.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const mins = Math.min(999, Math.max(1, Math.ceil(words / 200)));
  const author = controller.profile?.name ?? 'Você';
  const nb = findNotebook(controller.settings, current.notebook);

  return (
    <div className="h-full flex flex-col bg-[#070A18]">
      {/* Editor top bar */}
      <header className="px-4 sm:px-8 py-2.5 flex items-center gap-2 border-b border-[#23263A] shrink-0">
        {/* Notebook selector */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            title="Mover para caderno"
            onClick={() => setNotebookMenuOpen((v) => !v)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#151827] transition-colors cursor-pointer"
          >
            <span
              className="w-2.5 h-2.5 rounded-[3px] shrink-0"
              style={{ backgroundColor: nb ? argbToCss(nb.color) : '#6B7288' }}
            />
            <span className="text-xs text-[#9AA3B8] max-w-[120px] truncate">
              {current.notebook}
            </span>
            <ChevronDown size={15} className="text-[#6B7288]" />
          </button>
          {notebookMenuOpen && (
            <div className="absolute left-0 top-full mt-1 z-30 min-w-[180px] rounded-xl bg-[#151827] border border-[#23263A] shadow-xl py-1">
              {controller.settings.notebooks.map((n) => (
                <button
                  key={n.name}
                  type="button"
                  onClick={() => {
                    setNotebookMenuOpen(false);
                    void applyPatch({ notebook: n.name });
                  }}
                  className="w-full px-3.5 py-2 flex items-center gap-2.5 text-sm text-[#F4F6FF] hover:bg-[#1E1B4B]/60 text-left cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                    style={{ backgroundColor: argbToCss(n.color) }}
                  />
                  <span className="truncate">{n.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1" />

        {/* Edit / Preview segmented button */}
        <div className="inline-flex rounded-full border border-[#23263A] overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => setPreview(false)}
            className={`px-3 sm:px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              !preview
                ? 'bg-[#1E1B4B] text-[#6366F1]'
                : 'bg-transparent text-[#9AA3B8] hover:text-[#F4F6FF]'
            }`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className={`px-3 sm:px-3.5 py-1.5 text-xs font-medium border-l border-[#23263A] transition-colors cursor-pointer ${
              preview
                ? 'bg-[#1E1B4B] text-[#6366F1]'
                : 'bg-transparent text-[#9AA3B8] hover:text-[#F4F6FF]'
            }`}
          >
            Visualizar
          </button>
        </div>

        <button
          type="button"
          title="Favoritar"
          onClick={() => void applyPatch({ favorite: !current.favorite })}
          className="p-2 rounded-full hover:bg-[#151827] transition-colors cursor-pointer"
        >
          <Star
            size={19}
            className={
              current.favorite ? 'text-[#FBBF24] fill-[#FBBF24]' : 'text-[#9AA3B8]'
            }
          />
        </button>

        {current.deleted && (
          <button
            type="button"
            onClick={() => void controller.deleteForever(current.id)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer"
          >
            Excluir de vez
          </button>
        )}

        <button
          type="button"
          title={current.deleted ? 'Restaurar' : 'Mover para a lixeira'}
          onClick={() => void applyPatch({ deleted: !current.deleted })}
          className="p-2 rounded-full hover:bg-[#151827] text-[#9AA3B8] hover:text-[#F4F6FF] transition-colors cursor-pointer"
        >
          {current.deleted ? <RotateCcw size={18} /> : <Trash2 size={18} />}
        </button>

        <button
          type="button"
          disabled={saved}
          onClick={() => void flush()}
          className={`px-4 py-2 rounded-[10px] text-xs font-semibold transition-colors shrink-0 ${
            saved
              ? 'bg-[#151827] text-[#6B7288] cursor-default'
              : 'bg-[#6366F1] hover:bg-[#5558E6] text-white cursor-pointer'
          }`}
        >
          {saved ? 'Salvo' : 'Salvar'}
        </button>
      </header>

      {/* Scrollable editor body */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-7">
        <div className="max-w-[820px] mx-auto">
          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              scheduleSave(e.target.value, content);
            }}
            placeholder="Título"
            className="mem-serif w-full resize-none overflow-hidden bg-transparent text-[32px] sm:text-[38px] font-bold leading-[1.2] text-[#F4F6FF] placeholder-[#6B7288] focus:outline-none"
          />

          {/* Metadata row */}
          <div className="mt-3.5 flex items-center flex-wrap gap-y-1 text-xs">
            <Avatar label={author} size={24} url={controller.profile?.picture} />
            <span className="ml-2 font-bold text-[#F4F6FF]">{author}</span>
            <span className="text-[#9AA3B8] whitespace-pre">
              {`  ·  ${formatEditorDate(current.updatedAt)}  ·  ${mins} min de leitura`}
            </span>
          </div>

          {/* Tags row */}
          <div className="mt-3.5 flex items-center flex-wrap gap-2">
            {current.tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1E1B4B] text-[11px] text-[#A5B4FC]"
              >
                <span># {t}</span>
                <button
                  type="button"
                  onClick={() =>
                    void applyPatch({
                      tags: current.tags.filter((x) => x !== t),
                    })
                  }
                  className="text-[#A5B4FC]/70 hover:text-[#F4F6FF] cursor-pointer"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => setTagDialogOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-[#151827] border border-[#23263A] text-[11px] text-[#9AA3B8] hover:text-[#F4F6FF] hover:border-[#3730A3] transition-colors cursor-pointer"
            >
              + tag
            </button>
          </div>

          {/* Toolbar */}
          <div className="mt-[18px] border-t border-b border-[#23263A] py-1 flex items-center gap-0.5 overflow-x-auto">
            <ToolbarButton
              tip="Negrito"
              disabled={preview}
              onClick={() => wrapSelection('**')}
            >
              <span className="text-sm font-bold text-[#C7CBDD]">B</span>
            </ToolbarButton>
            <ToolbarButton
              tip="Itálico"
              disabled={preview}
              onClick={() => wrapSelection('*')}
            >
              <span className="text-sm italic font-semibold text-[#C7CBDD]">I</span>
            </ToolbarButton>
            <ToolbarButton
              tip="Tachado"
              disabled={preview}
              onClick={() => wrapSelection('~~')}
            >
              <span className="text-sm line-through text-[#C7CBDD]">S</span>
            </ToolbarButton>
            <ToolbarButton
              tip="Título"
              disabled={preview}
              onClick={() => prefixLine('# ')}
            >
              <span className="text-sm font-bold text-[#C7CBDD]">H1</span>
            </ToolbarButton>
            <ToolbarButton
              tip="Subtítulo"
              disabled={preview}
              onClick={() => prefixLine('## ')}
            >
              <span className="text-sm font-bold text-[#C7CBDD]">H2</span>
            </ToolbarButton>
            <ToolbarButton
              tip="Lista"
              disabled={preview}
              onClick={() => prefixLine('- ')}
            >
              <List size={18} className="text-[#C7CBDD]" />
            </ToolbarButton>
            <ToolbarButton
              tip="Checklist"
              disabled={preview}
              onClick={() => prefixLine('- [ ] ')}
            >
              <CheckSquare size={17} className="text-[#C7CBDD]" />
            </ToolbarButton>
            <ToolbarButton
              tip="Destaque"
              disabled={preview}
              onClick={() => prefixLine('> ')}
            >
              <Quote size={17} className="text-[#C7CBDD]" />
            </ToolbarButton>
            <ToolbarButton
              tip="Código"
              disabled={preview}
              onClick={() => wrapSelection('`')}
            >
              <Code size={18} className="text-[#C7CBDD]" />
            </ToolbarButton>
            <div className="w-px h-5 mx-1.5 bg-[#23263A] shrink-0" />
            <ToolbarButton
              tip="Anexar ao Google Drive"
              disabled={false}
              onClick={handleAttachClick}
            >
              <Paperclip size={18} className="text-[#6366F1]" />
            </ToolbarButton>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => void handleFileSelected(e)}
            />
          </div>

          {/* Body or Markdown preview */}
          <div className="mt-5">
            {preview ? (
              <div className="min-h-[260px]">
                <MarkdownView text={content} onToggle={handleToggleLine} />
              </div>
            ) : (
              <textarea
                ref={contentRef}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  scheduleSave(title, e.target.value);
                }}
                placeholder="Comece a escrever... use a barra acima para formatar."
                className="w-full min-h-[260px] resize-none overflow-hidden bg-transparent text-[15px] leading-[1.7] text-[#C7CBDD] placeholder-[#6B7288] focus:outline-none"
              />
            )}
          </div>

          {/* Attachments */}
          {(current.attachments.length > 0 || uploading !== null) && (
            <div className="mt-6">
              <p className="text-[10px] font-bold tracking-[0.08em] text-[#6B7288] uppercase">
                ANEXOS
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3">
                {current.attachments.map((a) => {
                  const ext = a.name.includes('.')
                    ? a.name.split('.').pop()!.toUpperCase().slice(0, 4)
                    : 'ARQ';
                  return (
                    <div
                      key={a.id}
                      className="w-full sm:w-[330px] p-3 rounded-xl bg-[#151827] border border-[#23263A] flex items-center gap-3"
                    >
                      <div className="w-11 h-[52px] rounded-lg bg-[#1E1B4B] flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-extrabold text-[#6366F1]">
                          {ext}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-[#F4F6FF]">
                          {a.name}
                        </p>
                        <p className="text-[11px] text-[#9AA3B8] mt-0.5">
                          {formatBytes(a.size)} · Google Drive
                        </p>
                        <a
                          href={a.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1 text-[11px] font-bold text-[#6366F1] hover:underline"
                        >
                          Abrir arquivo
                        </a>
                      </div>
                      <button
                        type="button"
                        title="Remover anexo"
                        onClick={() => void handleRemoveAttachment(a)}
                        className="p-1.5 rounded-lg text-[#6B7288] hover:text-[#F87171] hover:bg-[#1E1B4B]/40 cursor-pointer"
                      >
                        <X size={17} />
                      </button>
                    </div>
                  );
                })}
                {uploading !== null && (
                  <div className="w-full sm:w-[330px] p-3.5 rounded-xl border border-[#3730A3]">
                    <p className="truncate text-xs text-[#F4F6FF]">
                      Enviando {uploading}
                    </p>
                    <div className="mt-2.5 h-1.5 rounded bg-[#1E1B4B] overflow-hidden">
                      <div
                        className="h-full bg-[#6366F1] transition-all duration-150"
                        style={{ width: `${Math.round(progress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer status */}
          <div className="mt-7 flex items-center text-[11px] text-[#6B7288]">
            {saved ? (
              <CheckCircle2 size={14} className="text-[#34D399] shrink-0" />
            ) : (
              <RefreshCw size={13} className="text-[#6B7288] animate-spin shrink-0" />
            )}
            <span className="ml-1.5">
              {saved
                ? `Salvo automaticamente às ${formatTime(current.updatedAt)}`
                : 'Salvando...'}
            </span>
            <span className="flex-1" />
            <span>{words} palavras</span>
          </div>
        </div>
      </div>

      {/* Add tag modal */}
      {tagDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setTagDialogOpen(false)}
        >
          <form
            onSubmit={(e) => void handleAddTag(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] rounded-2xl bg-[#151827] border border-[#23263A] p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-[#F4F6FF]">Nova tag</h3>
            <input
              type="text"
              autoFocus
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              placeholder="ex.: estratégia"
              className="mt-4 w-full rounded-[10px] bg-[#0E101E] px-3.5 py-2.5 text-sm text-[#F4F6FF] placeholder-[#6B7288] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            />
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTagDialogOpen(false)}
                className="px-4 py-2 rounded-[10px] text-sm font-medium text-[#A5B4FC] hover:bg-[#1E1B4B]/50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[10px] text-sm font-semibold bg-[#6366F1] text-white hover:bg-[#5558E6] cursor-pointer"
              >
                Adicionar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ToolbarButton({
  tip,
  disabled,
  onClick,
  children,
}: {
  tip: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={tip}
      disabled={disabled}
      onClick={onClick}
      className={`w-[38px] h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
        disabled
          ? 'opacity-50 cursor-default'
          : 'hover:bg-[#151827] cursor-pointer'
      }`}
    >
      {children}
    </button>
  );
}
