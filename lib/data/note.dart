class Attachment {
  Attachment({
    required this.id,
    required this.name,
    required this.size,
    required this.mime,
    required this.link,
  });

  final String id;
  final String name;
  final int size;
  final String mime;
  final String link;

  Map<String, Object?> toMap() =>
      {'id': id, 'name': name, 'size': size, 'mime': mime, 'link': link};

  factory Attachment.fromMap(Map<String, Object?> m) => Attachment(
        id: m['id'] as String,
        name: (m['name'] as String?) ?? 'arquivo',
        size: (m['size'] as num?)?.toInt() ?? 0,
        mime: (m['mime'] as String?) ?? 'application/octet-stream',
        link: (m['link'] as String?) ?? '',
      );
}

class Note {
  Note({
    required this.id,
    required this.title,
    required this.content,
    required this.updatedAt,
    required this.createdAt,
    this.notebook = 'Ideias',
    this.tags = const [],
    this.favorite = false,
    this.deleted = false,
    this.attachments = const [],
  });

  final String id;
  final String title;
  final String content;
  final DateTime updatedAt;
  final DateTime createdAt;
  final String notebook;
  final List<String> tags;
  final bool favorite;
  final bool deleted;
  final List<Attachment> attachments;

  Note copyWith({
    String? title,
    String? content,
    String? notebook,
    List<String>? tags,
    bool? favorite,
    bool? deleted,
    List<Attachment>? attachments,
  }) =>
      Note(
        id: id,
        title: title ?? this.title,
        content: content ?? this.content,
        updatedAt: DateTime.now().toUtc(),
        createdAt: createdAt,
        notebook: notebook ?? this.notebook,
        tags: tags ?? this.tags,
        favorite: favorite ?? this.favorite,
        deleted: deleted ?? this.deleted,
        attachments: attachments ?? this.attachments,
      );

  Map<String, Object?> toMap() => {
        'id': id,
        'title': title,
        'content': content,
        'updatedAt': updatedAt.toUtc().toIso8601String(),
        'createdAt': createdAt.toUtc().toIso8601String(),
        'notebook': notebook,
        'tags': tags,
        'favorite': favorite,
        'deleted': deleted,
        'attachments': attachments.map((a) => a.toMap()).toList(),
      };

  factory Note.fromMap(Map<String, Object?> m) {
    final updated =
        DateTime.tryParse((m['updatedAt'] as String?) ?? '') ?? DateTime.now();
    return Note(
      id: m['id'] as String,
      title: (m['title'] as String?) ?? '',
      content: (m['content'] as String?) ?? '',
      updatedAt: updated.toUtc(),
      createdAt:
          (DateTime.tryParse((m['createdAt'] as String?) ?? '') ?? updated)
              .toUtc(),
      notebook: (m['notebook'] as String?) ?? 'Ideias',
      tags: ((m['tags'] as List?) ?? const []).cast<String>(),
      favorite: (m['favorite'] as bool?) ?? false,
      deleted: (m['deleted'] as bool?) ?? false,
      attachments: ((m['attachments'] as List?) ?? const [])
          .map((e) => Attachment.fromMap(Map<String, Object?>.from(e as Map)))
          .toList(),
    );
  }
}
