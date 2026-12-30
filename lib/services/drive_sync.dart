import 'dart:convert';

import 'package:googleapis/drive/v3.dart' as drive;
import 'package:http/http.dart' as http;

import '../data/app_settings.dart';
import '../data/note.dart';
import '../data/notes_repository.dart';

class StorageInfo {
  StorageInfo(this.used, this.limit);
  final int used;
  final int? limit;
}

class DriveSync {
  DriveSync(http.Client client) : api = drive.DriveApi(client);

  final drive.DriveApi api;

  Future<List<drive.File>> listChanged(DateTime? since) async {
    final out = <drive.File>[];
    final q = StringBuffer('trashed=false');
    if (since != null) {
      final t = DateTime.fromMillisecondsSinceEpoch(
        since.millisecondsSinceEpoch,
        isUtc: true,
      ).toIso8601String();
      q.write(" and modifiedTime > '$t'");
    }
    String? token;
    do {
      final r = await api.files.list(
        spaces: 'appDataFolder',
        q: q.toString(),
        pageSize: 100,
        pageToken: token,
        $fields: 'nextPageToken, files(id,name,modifiedTime)',
      );
      out.addAll(r.files ?? const []);
      token = r.nextPageToken;
    } while (token != null);
    return out;
  }

  Future<String> download(String id) async {
    final media = await api.files.get(
      id,
      downloadOptions: drive.DownloadOptions.fullMedia,
    ) as drive.Media;
    final bytes = <int>[];
    await for (final chunk in media.stream) {
      bytes.addAll(chunk);
    }
    return utf8.decode(bytes);
  }

  Future<String> upsert({
    String? driveId,
    required String name,
    required String json,
  }) async {
    final bytes = utf8.encode(json);
    final media = drive.Media(
      Stream.value(bytes),
      bytes.length,
      contentType: 'application/json',
    );
    if (driveId != null) {
      await api.files.update(drive.File(), driveId, uploadMedia: media);
      return driveId;
    }
    final meta = drive.File()
      ..name = name
      ..parents = ['appDataFolder'];
    final r = await api.files.create(meta, uploadMedia: media);
    return r.id!;
  }

  Future<void> delete(String id) async {
    try {
      await api.files.delete(id);
    } catch (_) {}
  }

  Future<StorageInfo?> quota() async {
    final about = await api.about.get($fields: 'storageQuota');
    final q = about.storageQuota;
    if (q == null) return null;
    return StorageInfo(
      int.tryParse(q.usage ?? '') ?? 0,
      int.tryParse(q.limit ?? ''),
    );
  }
}

class SyncEngine {
  SyncEngine(this.repo, this.drive);

  final NotesRepository repo;
  final DriveSync drive;

  static String noteFile(String id) => 'note_$id.json';
  static const settingsFile = 'settings.json';

  Future<void> run() async {
    final since = await repo.lastSync();
    final started = DateTime.now().toUtc();
    final ids = await repo.driveIds();

    final remote = await drive.listChanged(
      since?.subtract(const Duration(seconds: 10)),
    );

    for (final f in remote) {
      final name = f.name ?? '';
      final id = f.id;
      if (id == null) continue;
      if (name.startsWith('note_') && name.endsWith('.json')) {
        final noteId = name.substring(5, name.length - 5);
        await repo.rememberDriveId(noteId, id);
        ids[noteId] = id;
        final data = jsonDecode(await drive.download(id));
        final incoming = Note.fromMap(Map<String, Object?>.from(data as Map));
        final local = await repo.get(incoming.id);
        if (local == null || incoming.updatedAt.isAfter(local.updatedAt)) {
          await repo.putRemote(incoming);
        }
      } else if (name == settingsFile) {
        await repo.rememberDriveId('settings', id);
        ids['settings'] = id;
        final data = jsonDecode(await drive.download(id));
        final incoming =
            AppSettings.fromMap(Map<String, Object?>.from(data as Map));
        final local = await repo.loadSettings();
        if (incoming.updatedAt.isAfter(local.updatedAt)) {
          await repo.saveSettings(incoming, fromUser: false);
        }
      }
    }

    final dirty = await repo.changedSince(since);
    for (final n in dirty) {
      final newId = await drive.upsert(
        driveId: ids[n.id],
        name: noteFile(n.id),
        json: jsonEncode(n.toMap()),
      );
      if (ids[n.id] != newId) await repo.rememberDriveId(n.id, newId);
    }

    final settings = await repo.loadSettings();
    final settingsDirty = settings.updatedAt.millisecondsSinceEpoch > 0 &&
        (since == null || settings.updatedAt.isAfter(since));
    if (settingsDirty) {
      final newId = await drive.upsert(
        driveId: ids['settings'],
        name: settingsFile,
        json: jsonEncode(settings.toMap()),
      );
      if (ids['settings'] != newId) await repo.rememberDriveId('settings', newId);
    }

    await repo.setLastSync(started);
  }

  Future<void> deleteRemote(String noteId) async {
    final ids = await repo.driveIds();
    final id = ids[noteId];
    if (id != null) {
      await drive.delete(id);
      await repo.forgetDriveId(noteId);
    }
  }
}
