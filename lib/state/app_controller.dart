import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:googleapis_auth/googleapis_auth.dart' show AccessDeniedException;
import 'package:http/http.dart' as http;

import '../data/app_settings.dart';
import '../data/local_db.dart';
import '../data/notes_repository.dart';
import '../services/attachment_service.dart';
import '../services/drive_sync.dart';
import '../services/google_session.dart';
import '../services/lock_service.dart';
import '../services/session_factory.dart';

enum SyncState { signedOut, syncing, synced, needsLogin, error }

class Profile {
  Profile(this.name, this.email, this.picture);
  final String name;
  final String email;
  final String? picture;
}

class AppController extends ChangeNotifier {
  late final NotesRepository repo;
  final GoogleSession session = createSession();
  final LockService lock = LockService();

  bool ready = false;
  SyncState sync = SyncState.signedOut;
  String? syncError;
  DateTime? lastSync;
  Profile? profile;
  StorageInfo? storage;
  AppSettings settings = AppSettings.defaults();

  http.Client? _client;
  DriveSync? _drive;
  AttachmentService? attachments;
  Timer? _timer;
  Timer? _debounce;
  bool _busy = false;

  Future<void> init() async {
    repo = NotesRepository(await LocalDb.open());
    settings = await repo.loadSettings();
    await lock.load();
    ready = true;
    notifyListeners();

    repo.localChanges.listen((_) {
      _debounce?.cancel();
      _debounce = Timer(const Duration(seconds: 3), syncNow);
    });

    try {
      final client = await session.restore();
      if (client != null) await _attach(client);
    } catch (_) {}
  }

  Future<void> _attach(http.Client client) async {
    _client = client;
    _drive = DriveSync(client);
    attachments = AttachmentService(client);
    try {
      final r = await client
          .get(Uri.parse('https://www.googleapis.com/oauth2/v3/userinfo'));
      final m = jsonDecode(r.body) as Map<String, dynamic>;
      profile = Profile(
        (m['name'] as String?) ?? (m['email'] as String? ?? 'Voce'),
        (m['email'] as String?) ?? '',
        m['picture'] as String?,
      );
    } catch (_) {}
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 30), (_) => syncNow());
    notifyListeners();
    await syncNow();
  }

  Future<void> signIn() async {
    final client = await session.signIn();
    await _attach(client);
  }

  Future<void> signOut() async {
    _timer?.cancel();
    await session.signOut();
    _client = null;
    _drive = null;
    attachments = null;
    profile = null;
    storage = null;
    sync = SyncState.signedOut;
    notifyListeners();
  }

  Future<void> syncNow() async {
    final d = _drive;
    if (d == null || _busy) return;
    _busy = true;
    sync = SyncState.syncing;
    notifyListeners();
    try {
      await SyncEngine(repo, d).run();
      settings = await repo.loadSettings();
      lastSync = DateTime.now();
      sync = SyncState.synced;
      syncError = null;
      try {
        storage = await d.quota();
      } catch (_) {}
    } catch (e) {
      final unauthorized = (e is drive.DetailedApiRequestError &&
              e.status == 401) ||
          e is AccessDeniedException;
      if (unauthorized) {
        sync = SyncState.needsLogin;
        _drive = null;
        attachments = null;
      } else {
        sync = SyncState.error;
        syncError = e.toString();
      }
    } finally {
      _busy = false;
      notifyListeners();
    }
  }

  Future<void> saveSettings(AppSettings s) async {
    settings = AppSettings(
      notebooks: s.notebooks,
      updatedAt: DateTime.now().toUtc(),
    );
    await repo.saveSettings(settings);
    notifyListeners();
  }

  Future<void> addNotebook(String name, int color) async {
    final n = name.trim();
    if (n.isEmpty || settings.find(n) != null) return;
    await saveSettings(AppSettings(
      notebooks: [...settings.notebooks, Notebook(n, color)],
      updatedAt: settings.updatedAt,
    ));
  }

  Future<void> deleteForever(String noteId) async {
    final d = _drive;
    if (d != null) {
      try {
        await SyncEngine(repo, d).deleteRemote(noteId);
      } catch (_) {}
    }
    await repo.purge(noteId);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _debounce?.cancel();
    super.dispose();
  }
}
