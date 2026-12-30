import 'package:flutter/material.dart';

import '../core/theme.dart';
import '../data/note.dart';
import '../state/app_controller.dart';
import 'widgets.dart';

enum Section { all, today, favorites, trash }

class Sidebar extends StatelessWidget {
  const Sidebar({
    super.key,
    required this.c,
    required this.notes,
    required this.trashCount,
    required this.section,
    required this.notebook,
    required this.tag,
    required this.onSection,
    required this.onNotebook,
    required this.onTag,
  });

  final AppController c;
  final List<Note> notes;
  final int trashCount;
  final Section section;
  final String? notebook;
  final String? tag;
  final ValueChanged<Section> onSection;
  final ValueChanged<String> onNotebook;
  final ValueChanged<String> onTag;

  bool _today(DateTime d) {
    final l = d.toLocal();
    final n = DateTime.now();
    return l.year == n.year && l.month == n.month && l.day == n.day;
  }

  Future<void> _addNotebook(BuildContext context) async {
    final ctrl = TextEditingController();
    var color = 0xFF2F6BFF;
    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: const Text('Novo caderno'),
          content: SizedBox(
            width: 320,
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              TextField(
                controller: ctrl,
                autofocus: true,
                decoration: const InputDecoration(hintText: 'Nome do caderno'),
              ),
              const SizedBox(height: 16),
              Wrap(spacing: 10, children: [
                for (final p in const [
                  0xFF2F6BFF,
                  0xFF2BA38A,
                  0xFFE5A23B,
                  0xFFD9645F,
                  0xFF8B6BD9,
                  0xFF6B7A90,
                ])
                  GestureDetector(
                    onTap: () => setS(() => color = p),
                    child: Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: Color(p),
                        shape: BoxShape.circle,
                        border: Border.all(
                            color: color == p ? P.ink : Colors.transparent,
                            width: 2),
                      ),
                    ),
                  ),
              ]),
            ]),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancelar')),
            FilledButton(
              onPressed: () {
                c.addNotebook(ctrl.text, color);
                Navigator.pop(ctx);
              },
              child: const Text('Criar'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tags = <String>{for (final n in notes) ...n.tags}.toList()..sort();
    final p = c.profile;
    return Container(
      color: P.sidebar,
      child: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 16),
              children: [
                Row(children: [
                  Avatar(label: p?.name ?? 'M', url: p?.picture, size: 38),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(p?.name ?? 'Espaço local',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                color: P.ink,
                                fontSize: 14)),
                        Text(p?.email ?? 'Somente neste dispositivo',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                color: P.muted, fontSize: 11)),
                      ],
                    ),
                  ),
                ]),
                const SizedBox(height: 26),
                _label('PRINCIPAL'),
                _item(Icons.notes_rounded, 'Todas as notas', notes.length,
                    section == Section.all && notebook == null && tag == null,
                    () => onSection(Section.all)),
                _item(
                    Icons.today_rounded,
                    'Hoje',
                    notes.where((n) => _today(n.updatedAt)).length,
                    section == Section.today,
                    () => onSection(Section.today)),
                _item(
                    Icons.star_outline_rounded,
                    'Favoritas',
                    notes.where((n) => n.favorite).length,
                    section == Section.favorites,
                    () => onSection(Section.favorites)),
                _item(Icons.delete_outline_rounded, 'Lixeira', trashCount,
                    section == Section.trash, () => onSection(Section.trash)),
                const SizedBox(height: 26),
                Row(children: [
                  Expanded(child: _label('CADERNOS')),
                  InkWell(
                    onTap: () => _addNotebook(context),
                    child: const Icon(Icons.add_rounded,
                        size: 18, color: P.muted),
                  ),
                ]),
                for (final nb in c.settings.notebooks)
                  _book(nb.name, Color(nb.color),
                      notes.where((n) => n.notebook == nb.name).length),
                if (tags.isNotEmpty) ...[
                  const SizedBox(height: 26),
                  _label('TAGS'),
                  for (final t in tags)
                    InkWell(
                      borderRadius: BorderRadius.circular(8),
                      onTap: () => onTag(t),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                            vertical: 7, horizontal: 8),
                        child: Row(children: [
                          Icon(Icons.tag_rounded,
                              size: 14, color: tag == t ? P.blue : P.faint),
                          const SizedBox(width: 8),
                          Text(t,
                              style: TextStyle(
                                  fontSize: 12.5,
                                  color: tag == t ? P.blue : P.muted)),
                        ]),
                      ),
                    ),
                ],
              ],
            ),
          ),
          _storage(),
        ],
      ),
    );
  }

  Widget _storage() {
    final s = c.storage;
    final signed = c.profile != null;
    final ratio = (s?.limit != null && s!.limit! > 0)
        ? (s.used / s.limit!).clamp(0.0, 1.0)
        : 0.0;
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: P.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Google Drive',
              style: TextStyle(
                  fontWeight: FontWeight.w700, color: P.ink, fontSize: 12)),
          const SizedBox(height: 4),
          Text(
            !signed
                ? 'Entre para ver o armazenamento'
                : s == null
                    ? 'Carregando...'
                    : s.limit == null
                        ? '${formatBytes(s.used)} usados'
                        : '${formatBytes(s.used)} de ${formatBytes(s.limit!)}',
            style: const TextStyle(color: P.muted, fontSize: 11),
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: ratio,
              minHeight: 6,
              backgroundColor: P.blueSoft,
              color: P.blue,
            ),
          ),
          const SizedBox(height: 8),
          const Text('Anexos grandes ficam no seu Drive',
              style: TextStyle(color: P.faint, fontSize: 10)),
        ],
      ),
    );
  }

  Widget _label(String s) => Padding(
        padding: const EdgeInsets.only(left: 8, bottom: 8),
        child: Text(s,
            style: const TextStyle(
                color: P.faint,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: .8)),
      );

  Widget _item(
          IconData icon, String label, int count, bool active, VoidCallback t) =>
      Padding(
        padding: const EdgeInsets.only(bottom: 2),
        child: InkWell(
          borderRadius: BorderRadius.circular(9),
          onTap: t,
          child: Container(
            height: 38,
            padding: const EdgeInsets.symmetric(horizontal: 10),
            decoration: BoxDecoration(
              color: active ? P.blueSoft : null,
              borderRadius: BorderRadius.circular(9),
            ),
            child: Row(children: [
              Icon(icon, size: 18, color: active ? P.blue : P.muted),
              const SizedBox(width: 12),
              Expanded(
                child: Text(label,
                    style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                        color: active ? P.blue : P.body)),
              ),
              if (count > 0)
                Text('$count',
                    style: TextStyle(
                        fontSize: 11, color: active ? P.blue : P.faint)),
            ]),
          ),
        ),
      );

  Widget _book(String name, Color color, int count) {
    final active = notebook == name;
    return Padding(
      padding: const EdgeInsets.only(bottom: 2),
      child: InkWell(
        borderRadius: BorderRadius.circular(9),
        onTap: () => onNotebook(name),
        child: Container(
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: active ? P.blueSoft : null,
            borderRadius: BorderRadius.circular(9),
          ),
          child: Row(children: [
            Container(
              width: 11,
              height: 11,
              decoration: BoxDecoration(
                  color: color, borderRadius: BorderRadius.circular(3)),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Text(name,
                  style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                      color: active ? P.blue : P.body)),
            ),
            Text('$count',
                style: TextStyle(
                    fontSize: 11, color: active ? P.blue : P.faint)),
          ]),
        ),
      ),
    );
  }
}
