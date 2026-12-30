import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../core/theme.dart';
import '../state/app_controller.dart';
import 'pin_pad.dart';
import 'widgets.dart';

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key, required this.c});

  final AppController c;

  Future<void> _setPin(BuildContext context) async {
    String? first;
    await showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: SizedBox(
            width: 300,
            child: StatefulBuilder(
              builder: (ctx, setS) => PinPad(
                key: ValueKey(first == null),
                title: first == null ? 'Crie um PIN' : 'Confirme o PIN',
                subtitle: first == null
                    ? 'Use 6 números para proteger o Memorium'
                    : 'Digite o mesmo PIN novamente',
                onSubmit: (pin) async {
                  if (first == null) {
                    setS(() => first = pin);
                    return null;
                  }
                  if (pin != first) {
                    setS(() => first = null);
                    return 'Os PINs não coincidem. Tente de novo.';
                  }
                  await c.lock.setPin(pin);
                  if (ctx.mounted) Navigator.pop(ctx);
                  return null;
                },
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _confirmDisable(BuildContext context) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: SizedBox(
            width: 300,
            child: PinPad(
              title: 'Desativar bloqueio',
              subtitle: 'Digite seu PIN atual',
              onSubmit: (pin) async {
                if (!await c.lock.checkPin(pin)) return 'PIN incorreto.';
                await c.lock.disable();
                if (ctx.mounted) Navigator.pop(ctx);
                return null;
              },
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.white,
        scrolledUnderElevation: 0,
        title: Text('Configurações',
            style: serif.copyWith(
                fontWeight: FontWeight.w700, color: P.ink, fontSize: 22)),
      ),
      body: ListenableBuilder(
        listenable: Listenable.merge([c, c.lock]),
        builder: (context, _) {
          final lock = c.lock;
          final p = c.profile;
          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: [
                  _title('CONTA E SINCRONIZAÇÃO'),
                  _card([
                    ListTile(
                      leading: Avatar(
                          label: p?.name ?? '?', url: p?.picture, size: 40),
                      title: Text(p?.name ?? 'Não conectado'),
                      subtitle: Text(p?.email ??
                          'Entre com o Google para sincronizar em todos os dispositivos'),
                      trailing: p == null
                          ? FilledButton(
                              onPressed: () async {
                                final m = ScaffoldMessenger.of(context);
                                try {
                                  await c.signIn();
                                } catch (e) {
                                  m.showSnackBar(
                                      SnackBar(content: Text('$e')));
                                }
                              },
                              child: const Text('Entrar'))
                          : OutlinedButton(
                              onPressed: c.signOut, child: const Text('Sair')),
                    ),
                    if (p != null)
                      ListTile(
                        leading: const Icon(Icons.sync_rounded, color: P.blue),
                        title: const Text('Sincronizar agora'),
                        subtitle: Text(c.lastSync == null
                            ? 'Ainda não sincronizado'
                            : 'Última vez: ${DateFormat("d MMM, HH:mm", 'pt_BR').format(c.lastSync!)}'),
                        onTap: c.syncNow,
                      ),
                  ]),
                  const SizedBox(height: 24),
                  _title('SEGURANÇA'),
                  _card([
                    SwitchListTile(
                      secondary:
                          const Icon(Icons.lock_outline_rounded, color: P.blue),
                      title: const Text('Bloqueio por PIN'),
                      subtitle: const Text('Pede o PIN ao abrir o aplicativo'),
                      value: lock.enabled,
                      activeColor: P.blue,
                      onChanged: (v) =>
                          v ? _setPin(context) : _confirmDisable(context),
                    ),
                    if (lock.enabled) ...[
                      ListTile(
                        leading: const Icon(Icons.pin_outlined, color: P.muted),
                        title: const Text('Alterar PIN'),
                        onTap: () => _setPin(context),
                      ),
                      if (lock.biometricAvailable)
                        SwitchListTile(
                          secondary: const Icon(Icons.fingerprint_rounded,
                              color: P.blue),
                          title: const Text('Desbloquear com biometria'),
                          subtitle:
                              const Text('Digital, rosto ou Windows Hello'),
                          value: lock.biometricEnabled,
                          activeColor: P.blue,
                          onChanged: (v) async {
                            if (v && !await lock.confirmBiometrics()) return;
                            await lock.setBiometric(v);
                          },
                        ),
                      ListTile(
                        leading:
                            const Icon(Icons.timer_outlined, color: P.muted),
                        title: const Text('Bloquear ao voltar após'),
                        trailing: DropdownButton<int>(
                          value: lock.lockAfterSeconds,
                          underline: const SizedBox.shrink(),
                          items: const [
                            DropdownMenuItem(
                                value: 0, child: Text('Imediatamente')),
                            DropdownMenuItem(value: 30, child: Text('30 s')),
                            DropdownMenuItem(value: 60, child: Text('1 min')),
                            DropdownMenuItem(value: 300, child: Text('5 min')),
                          ],
                          onChanged: (v) => lock.setLockAfter(v ?? 0),
                        ),
                      ),
                      ListTile(
                        leading: const Icon(Icons.lock_clock_rounded,
                            color: P.muted),
                        title: const Text('Bloquear agora'),
                        onTap: () {
                          Navigator.pop(context);
                          lock.lockNow();
                        },
                      ),
                    ],
                  ]),
                  const SizedBox(height: 24),
                  _title('SOBRE'),
                  _card(const [
                    ListTile(
                      leading: Icon(Icons.info_outline_rounded, color: P.muted),
                      title: Text('Memorium 1.0.0'),
                      subtitle: Text(
                          'Notas sincronizadas via Google Drive, anexos grandes no Drive.'),
                    ),
                  ]),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _title(String s) => Padding(
        padding: const EdgeInsets.only(left: 8, bottom: 8),
        child: Text(s,
            style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: .8,
                color: P.faint)),
      );

  Widget _card(List<Widget> children) => Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: P.line),
        ),
        child: Column(children: children),
      );
}
