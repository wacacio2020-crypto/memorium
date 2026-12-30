import { useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Lock,
  KeyRound,
  Timer,
  LockKeyhole,
  Info,
} from 'lucide-react';
import { formatListDate } from '../lib/config';
import type { AppController } from '../state/appController';
import { PinPad } from './PinPad';
import { Avatar } from './Widgets';

interface SettingsPageProps {
  controller: AppController;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function SettingsPage({ controller, onClose, onNotify }: SettingsPageProps) {
  const [pinModal, setPinModal] = useState<'set' | 'disable' | null>(null);
  const [firstPin, setFirstPin] = useState<string | null>(null);

  const lock = controller.lock;
  const p = controller.profile;

  function openSetPin() {
    setFirstPin(null);
    setPinModal('set');
  }

  async function handleSignIn() {
    try {
      await controller.signIn();
    } catch (e) {
      onNotify(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#070A18] flex flex-col">
      <header className="h-16 px-4 flex items-center gap-3 border-b border-[#23263A] shrink-0">
        <button
          type="button"
          onClick={onClose}
          title="Voltar"
          className="p-2 rounded-full text-[#F4F6FF] hover:bg-[#151827] transition-colors cursor-pointer"
        >
          <ArrowLeft size={21} />
        </button>
        <h1 className="mem-serif text-[22px] font-bold text-[#F4F6FF]">
          Configurações
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-[640px] mx-auto space-y-6">
          {/* Account & Sync */}
          <section>
            <GroupLabel>CONTA E SINCRONIZAÇÃO</GroupLabel>
            <div className="rounded-[14px] bg-[#151827] border border-[#23263A] divide-y divide-[#23263A]">
              <div className="p-4 flex items-center gap-4">
                <Avatar label={p?.name ?? '?'} url={p?.picture} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#F4F6FF] truncate">
                    {p?.name ?? 'Não conectado'}
                  </p>
                  <p className="text-xs text-[#9AA3B8] mt-0.5">
                    {p?.email ??
                      'Entre com o Google para sincronizar em todos os dispositivos'}
                  </p>
                </div>
                {!p ? (
                  <button
                    type="button"
                    onClick={() => void handleSignIn()}
                    className="px-4 py-2 rounded-[10px] bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold shrink-0 cursor-pointer transition-colors"
                  >
                    Entrar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void controller.signOut()}
                    className="px-4 py-2 rounded-[10px] border border-[#23263A] hover:bg-[#1E1B4B]/50 text-[#F4F6FF] text-sm font-medium shrink-0 cursor-pointer transition-colors"
                  >
                    Sair
                  </button>
                )}
              </div>

              {p && (
                <button
                  type="button"
                  onClick={() => void controller.syncNow()}
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-[#1E1B4B]/30 transition-colors cursor-pointer"
                >
                  <RefreshCw size={20} className="text-[#6366F1] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F4F6FF]">
                      Sincronizar agora
                    </p>
                    <p className="text-xs text-[#9AA3B8] mt-0.5">
                      {controller.lastSync
                        ? `Última vez: ${formatListDate(controller.lastSync.toISOString())}`
                        : 'Ainda não sincronizado'}
                    </p>
                  </div>
                </button>
              )}
            </div>
          </section>

          {/* Security */}
          <section>
            <GroupLabel>SEGURANÇA</GroupLabel>
            <div className="rounded-[14px] bg-[#151827] border border-[#23263A] divide-y divide-[#23263A]">
              <div className="p-4 flex items-center gap-4">
                <Lock size={20} className="text-[#6366F1] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#F4F6FF]">
                    Bloqueio por PIN
                  </p>
                  <p className="text-xs text-[#9AA3B8] mt-0.5">
                    Pede o PIN ao abrir o aplicativo
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lock.enabled}
                  onClick={() => (lock.enabled ? setPinModal('disable') : openSetPin())}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    lock.enabled ? 'bg-[#6366F1]' : 'bg-[#23263A]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                      lock.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {lock.enabled && (
                <>
                  <button
                    type="button"
                    onClick={openSetPin}
                    className="w-full p-4 flex items-center gap-4 text-left hover:bg-[#1E1B4B]/30 transition-colors cursor-pointer"
                  >
                    <KeyRound size={20} className="text-[#9AA3B8] shrink-0" />
                    <span className="text-sm font-medium text-[#F4F6FF]">
                      Alterar PIN
                    </span>
                  </button>

                  <div className="p-4 flex items-center gap-4">
                    <Timer size={20} className="text-[#9AA3B8] shrink-0" />
                    <span className="flex-1 text-sm font-medium text-[#F4F6FF]">
                      Bloquear ao voltar após
                    </span>
                    <select
                      value={lock.lockAfterSeconds}
                      onChange={(e) => lock.setLockAfter(Number(e.target.value))}
                      className="rounded-lg bg-[#0E101E] border border-[#23263A] px-2.5 py-1.5 text-sm text-[#F4F6FF] focus:outline-none focus:ring-1 focus:ring-[#6366F1] cursor-pointer"
                    >
                      <option value={0}>Imediatamente</option>
                      <option value={30}>30 s</option>
                      <option value={60}>1 min</option>
                      <option value={300}>5 min</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      lock.lockNow();
                    }}
                    className="w-full p-4 flex items-center gap-4 text-left hover:bg-[#1E1B4B]/30 transition-colors cursor-pointer"
                  >
                    <LockKeyhole size={20} className="text-[#9AA3B8] shrink-0" />
                    <span className="text-sm font-medium text-[#F4F6FF]">
                      Bloquear agora
                    </span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* About */}
          <section>
            <GroupLabel>SOBRE</GroupLabel>
            <div className="rounded-[14px] bg-[#151827] border border-[#23263A] p-4 flex items-center gap-4">
              <Info size={20} className="text-[#9AA3B8] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#F4F6FF]">Memorium 1.0.0</p>
                <p className="text-xs text-[#9AA3B8] mt-0.5">
                  Notas sincronizadas via Google Drive, anexos grandes no Drive.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* PIN modal */}
      {pinModal !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPinModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[356px] rounded-2xl bg-[#151827] border border-[#23263A] p-7 shadow-2xl"
          >
            {pinModal === 'set' ? (
              <PinPad
                key={firstPin === null ? 'create' : 'confirm'}
                title={firstPin === null ? 'Crie um PIN' : 'Confirme o PIN'}
                subtitle={
                  firstPin === null
                    ? 'Use 6 números para proteger o Memorium'
                    : 'Digite o mesmo PIN novamente'
                }
                onSubmit={async (pin) => {
                  if (firstPin === null) {
                    setFirstPin(pin);
                    return null;
                  }
                  if (pin !== firstPin) {
                    setFirstPin(null);
                    return 'Os PINs não coincidem. Tente de novo.';
                  }
                  await lock.setPin(pin);
                  setPinModal(null);
                  setFirstPin(null);
                  return null;
                }}
              />
            ) : (
              <PinPad
                title="Desativar bloqueio"
                subtitle="Digite seu PIN atual"
                onSubmit={async (pin) => {
                  const ok = await lock.checkPin(pin);
                  if (!ok) return 'PIN incorreto.';
                  lock.disable();
                  setPinModal(null);
                  return null;
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GroupLabel({ children }: { children: string }) {
  return (
    <p className="pl-2 mb-2 text-[10px] font-bold tracking-[0.08em] text-[#6B7288] uppercase">
      {children}
    </p>
  );
}
