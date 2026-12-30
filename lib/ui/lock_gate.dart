import 'package:flutter/material.dart';

import '../core/theme.dart';
import '../services/lock_service.dart';
import 'pin_pad.dart';

class LockGate extends StatefulWidget {
  const LockGate({super.key, required this.lock, required this.child});

  final LockService lock;
  final Widget child;

  @override
  State<LockGate> createState() => _LockGateState();
}

class _LockGateState extends State<LockGate> with WidgetsBindingObserver {
  DateTime? _leftAt;
  bool _bioTried = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final lock = widget.lock;
    if (!lock.enabled) return;
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.hidden) {
      _leftAt ??= DateTime.now();
    } else if (state == AppLifecycleState.resumed) {
      final left = _leftAt;
      _leftAt = null;
      if (left != null &&
          DateTime.now().difference(left).inSeconds >= lock.lockAfterSeconds) {
        _bioTried = false;
        lock.lockNow();
      }
    }
  }

  Future<void> _bio() async {
    await widget.lock.unlockWithBiometrics();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.lock,
      builder: (context, _) {
        final lock = widget.lock;
        if (lock.locked && lock.biometricEnabled && !_bioTried) {
          _bioTried = true;
          WidgetsBinding.instance.addPostFrameCallback((_) => _bio());
        }
        if (!lock.locked) _bioTried = false;
        return Stack(
          children: [
            Positioned.fill(child: widget.child),
            if (lock.locked)
              Positioned.fill(
                child: Material(
                  color: Colors.white,
                  child: Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(18),
                            child: Image.asset('assets/icon/icon.png',
                                width: 72, height: 72),
                          ),
                          const SizedBox(height: 20),
                          PinPad(
                            title: 'Memorium bloqueado',
                            subtitle: lock.biometricEnabled
                                ? 'Digite seu PIN ou use a biometria'
                                : 'Digite seu PIN para continuar',
                            onSubmit: lock.tryUnlock,
                            onBiometric:
                                lock.biometricEnabled && lock.biometricAvailable
                                    ? _bio
                                    : null,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}
