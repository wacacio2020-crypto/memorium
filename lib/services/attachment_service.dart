import 'package:file_picker/file_picker.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:http/http.dart' as http;

import '../data/note.dart';

class AttachmentService {
  AttachmentService(http.Client client) : _api = drive.DriveApi(client);

  final drive.DriveApi _api;
  String? _folderId;

  static const _mimes = {
    'pdf': 'application/pdf',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'mp4': 'video/mp4',
    'mov': 'video/quicktime',
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav',
    'zip': 'application/zip',
    'txt': 'text/plain',
    'doc': 'application/msword',
    'docx':
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls': 'application/vnd.ms-excel',
    'xlsx':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'ppt': 'application/vnd.ms-powerpoint',
    'pptx':
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  };

  static String mimeFor(String name) {
    final i = name.lastIndexOf('.');
    final ext = i < 0 ? '' : name.substring(i + 1).toLowerCase();
    return _mimes[ext] ?? 'application/octet-stream';
  }

  Future<String> _folder() async {
    if (_folderId != null) return _folderId!;
    final found = await _api.files.list(
      q: "name='Memorium' and mimeType='application/vnd.google-apps.folder' and trashed=false",
      $fields: 'files(id)',
      pageSize: 1,
    );
    if (found.files != null && found.files!.isNotEmpty) {
      return _folderId = found.files!.first.id!;
    }
    final created = await _api.files.create(
      drive.File()
        ..name = 'Memorium'
        ..mimeType = 'application/vnd.google-apps.folder',
      $fields: 'id',
    );
    return _folderId = created.id!;
  }

  Future<Attachment> upload(
    PlatformFile file, {
    void Function(double progress)? onProgress,
  }) async {
    final source = file.readStream;
    if (source == null) {
      throw StateError('Nao foi possivel ler o arquivo selecionado.');
    }
    final total = file.size;
    var sent = 0;
    final stream = source.map((chunk) {
      sent += chunk.length;
      if (total > 0) onProgress?.call(sent / total);
      return chunk;
    });
    final mime = mimeFor(file.name);
    final meta = drive.File()
      ..name = file.name
      ..parents = [await _folder()];
    final result = await _api.files.create(
      meta,
      uploadMedia: drive.Media(stream, total, contentType: mime),
      uploadOptions: total > 5 * 1024 * 1024
          ? drive.ResumableUploadOptions()
          : drive.UploadOptions.defaultOptions,
      $fields: 'id,name,size,mimeType,webViewLink',
    );
    return Attachment(
      id: result.id!,
      name: result.name ?? file.name,
      size: int.tryParse(result.size ?? '') ?? total,
      mime: result.mimeType ?? mime,
      link: result.webViewLink ?? 'https://drive.google.com/file/d/${result.id}/view',
    );
  }

  Future<void> delete(String fileId) async {
    try {
      await _api.files.delete(fileId);
    } catch (_) {}
  }
}
