import 'dart:convert';
import 'dart:math';

import 'package:cryptography/cryptography.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:local_auth/local_auth.dart';

class LockService extends ChangeNotifier {
  final _store = const FlutterSecureStorage();
  final _auth = LocalAuthentication();

  bool enabled = false;
  bool biometricEnabled = false;
  bool biometricAvailable = false;
  int lockAfterSeconds = 0;
  bool locked = false;

  int _fails = 0;
  DateTime? _blockedUntil;

  static const _kHash = 'memorium_pin_hash';
  static const _kSalt = 'memorium_pin_salt';
  static const _kBio = 'memorium_bio';
  static const _kAfter = 'memorium_lock_after';

  Future<void> load() async {
    enabled = await _store.read(key: _kHash) != null;
    biometricEnabled = await _store.read(key: _kBio) == '1';
    lockAfterSeconds =
        int.tryParse(await _store.read(key: _kAfter) ?? '') ?? 0;
    if (!kIsWeb) {
      try {
        biometricAvailable =
            await _auth.canCheckBiometrics || await _auth.isDeviceSupported();
      } catch (_) {
        biometricAvailable = false;
      }
    }
    locked = enabled;
    notifyListeners();
  }

  Future<List<int>> _derive(String pin, List<int> salt) async {
    final algo = Pbkdf2(
      macAlgorithm: Hmac.sha256(),
      iterations: 100000,
      bits: 256,
    );
    final key = await algo.deriveKeyFromPassword(password: pin, nonce: salt);
    return key.extractBytes();
  }

  bool _equal(List<int> a, List<int> b) {
    if (a.length != b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      diff |= a[i] ^ b[i];
    }
    return diff == 0;
  }

  Future<void> setPin(String pin) async {
    final rnd = Random.secure();
    final salt = List<int>.generate(16, (_) => rnd.nextInt(256));
    final hash = await _derive(pin, salt);
    await _store.write(key: _kSalt, value: base64Encode(salt));
    await _store.write(key: _kHash, value: base64Encode(hash));
    enabled = true;
    notifyListeners();
  }

  Future<bool> checkPin(String pin) async {
    final salt = await _store.read(key: _kSalt);
    final hash = await _store.read(key: _kHash);
    if (salt == null || hash == null) return false;
    return _equal(await _derive(pin, base64Decode(salt)), base64Decode(hash));
  }

  Future<String?> tryUnlock(String pin) async {
    final now = DateTime.now();
    if (_blockedUntil != null && now.isBefore(_blockedUntil!)) {
      final s = _blockedUntil!.difference(now).inSeconds + 1;
      return 'Muitas tentativas. Aguarde ${s}s.';
    }
    if (await checkPin(pin)) {
      _fails = 0;
      locked = false;
      notifyListeners();
      return null;
    }
    _fails++;
    if (_fails >= 5) {
      _blockedUntil = now.add(const Duration(seconds: 30));
      _fails = 0;
      return 'Muitas tentativas. Aguarde 30s.';
    }
    return 'PIN incorreto.';
  }

  Future<bool> unlockWithBiometrics() async {
    if (!biometricEnabled || !biometricAvailable) return false;
    try {
      final ok = await _auth.authenticate(
        localizedReason: 'Desbloqueie o Memorium',
        options: const AuthenticationOptions(stickyAuth: true),
      );
      if (ok) {
        locked = false;
        notifyListeners();
      }
      return ok;
    } catch (_) {
      return false;
    }
  }

  Future<bool> confirmBiometrics() async {
    try {
      return await _auth.authenticate(
        localizedReason: 'Ative o desbloqueio biometrico',
        options: const AuthenticationOptions(stickyAuth: true),
      );
    } catch (_) {
      return false;
    }
  }

  Future<void> setBiometric(bool v) async {
    biometricEnabled = v;
    await _store.write(key: _kBio, value: v ? '1' : '0');
    notifyListeners();
  }

  Future<void> setLockAfter(int seconds) async {
    lockAfterSeconds = seconds;
    await _store.write(key: _kAfter, value: '$seconds');
    notifyListeners();
  }

  Future<void> disable() async {
    await _store.delete(key: _kHash);
    await _store.delete(key: _kSalt);
    await _store.delete(key: _kBio);
    enabled = false;
    biometricEnabled = false;
    locked = false;
    notifyListeners();
  }

  void lockNow() {
    if (!enabled) return;
    locked = true;
    notifyListeners();
  }
}
