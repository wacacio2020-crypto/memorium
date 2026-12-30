import 'dart:async';

import 'package:sembast/sembast.dart';
import 'package:uuid/uuid.dart';

import 'app_settings.dart';
import 'note.dart';

class NotesRepository {
  NotesRepository(this.db);

  final Database db;
  final _notes = stringMapStoreFactory.store('notes');
  final _meta = stringMapStoreFactory.store('meta');
  final _local = StreamController<void>.broadcast();
  final _uuid = const Uuid();

  Stream<void> get localChanges => _local.stream;

  Stream<List<Note>> watchAll() {
    final finder = Finder(sortOrders: [SortOrder('updatedAt', false)]);
    return _notes.query(finder: finder).onSnapshots(db).map(
          (s) => s.map((e) => Note.fromMap(e.value)).toList(growable: false),
        );
  }

  Future<Note?> get(String id) async {
    final v = await _notes.record(id).get(db);
    return v == null ? null : Note.fromMap(v);
  }

  Future<Note> create({required String notebook}) async {
    final now = DateTime.now().toUtc();
    final note = Note(
      id: _uuid.v4(),
      title: '',
      content: '',
      updatedAt: now,
      createdAt: now,
      notebook: notebook,
    );
    await _notes.record(note.id).put(db, note.toMap());
    _local.add(null);
    return note;
  }

  Future<void> update(Note note) async {
    await _notes.record(note.id).put(db, note.toMap());
    _local.add(null);
  }

  Future<void> putRemote(Note note) =>
      _notes.record(note.id).put(db, note.toMap());

  Future<void> purge(String id) => _notes.record(id).delete(db);

  Future<List<Note>> changedSince(DateTime? since) async {
    final all = await _notes.find(db);
    final notes = all.map((e) => Note.fromMap(e.value));
    if (since == null) return notes.toList();
    return notes.where((n) => n.updatedAt.isAfter(since)).toList();
  }

  Future<DateTime?> lastSync() async {
    final v = await _meta.record('sync').get(db);
    return DateTime.tryParse((v?['at'] as String?) ?? '')?.toUtc();
  }

  Future<void> setLastSync(DateTime t) =>
      _meta.record('sync').put(db, {'at': t.toUtc().toIso8601String()});

  Future<Map<String, String>> driveIds() async {
    final v = await _meta.record('driveIds').get(db);
    return {for (final e in (v ?? {}).entries) e.key: e.value as String};
  }

  Future<void> rememberDriveId(String key, String id) =>
      _meta.record('driveIds').put(db, {key: id}, merge: true);

  Future<void> forgetDriveId(String key) async {
    final ids = await driveIds();
    ids.remove(key);
    await _meta.record('driveIds').put(db, ids);
  }

  Future<AppSettings> loadSettings() async {
    final v = await _meta.record('settings').get(db);
    return v == null ? AppSettings.defaults() : AppSettings.fromMap(v);
  }

  Future<void> saveSettings(AppSettings s, {bool fromUser = true}) async {
    await _meta.record('settings').put(db, s.toMap());
    if (fromUser) _local.add(null);
  }
}
