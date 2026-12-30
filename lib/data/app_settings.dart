class Notebook {
  const Notebook(this.name, this.color);

  final String name;
  final int color;

  Map<String, Object?> toMap() => {'name': name, 'color': color};

  factory Notebook.fromMap(Map<String, Object?> m) =>
      Notebook(m['name'] as String, (m['color'] as num).toInt());
}

class AppSettings {
  AppSettings({required this.notebooks, required this.updatedAt});

  final List<Notebook> notebooks;
  final DateTime updatedAt;

  static const palette = <int>[
    0xFF2F6BFF,
    0xFF2BA38A,
    0xFFE5A23B,
    0xFFD9645F,
    0xFF8B6BD9,
    0xFF6B7A90,
  ];

  factory AppSettings.defaults() => AppSettings(
        notebooks: const [
          Notebook('Ideias', 0xFF2BA38A),
          Notebook('Projetos', 0xFF2F6BFF),
          Notebook('Estudos', 0xFFE5A23B),
          Notebook('Pessoal', 0xFFD9645F),
        ],
        updatedAt: DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
      );

  Map<String, Object?> toMap() => {
        'notebooks': notebooks.map((n) => n.toMap()).toList(),
        'updatedAt': updatedAt.toUtc().toIso8601String(),
      };

  factory AppSettings.fromMap(Map<String, Object?> m) => AppSettings(
        notebooks: ((m['notebooks'] as List?) ?? const [])
            .map((e) => Notebook.fromMap(Map<String, Object?>.from(e as Map)))
            .toList(),
        updatedAt: DateTime.tryParse((m['updatedAt'] as String?) ?? '')
                ?.toUtc() ??
            DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
      );

  Notebook? find(String name) {
    for (final n in notebooks) {
      if (n.name == name) return n;
    }
    return null;
  }
}
