import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../core/theme.dart';
import '../data/note.dart';
import '../state/app_controller.dart';

enum ListMode { recent, alpha, favorites }

class NoteList extends StatelessWidget {
  const NoteList({
    super.key,
    required this.c,
    required this.title,
    required this.notes,
    required this.selectedId,
    required this.mode,
    required this.onMode,
    required this.onSelect,
    required this.onNew,
    this.onQuery,
  });

  final AppController c;
  final String title;
  final List<Note> notes;
  final String? selectedId;
  final ListMode mode;
  final ValueChanged<ListMode> onMode;
  final ValueChanged<Note> onSelect;
  final VoidCallback onNew;
  final ValueChanged<String>? onQuery;

  String _when(DateTime d) {
    final l = d.toLocal();
    final n = DateTime.now();
    if (l.year == n.year && l.month == n.month && l.day == n.day) {
      return 'Hoje, ${DateFormat.Hm().format(l)}';
    }
    if (n.difference(l).inHours < 48 && l.day == n.day - 1) return 'Ontem';
    return DateFormat('d MMM', 'pt_BR').format(l);
  }

  String _snippet(String s) => s
      .replaceAll(RegExp(r'^(#+ |> |- \[[ x]\] |- )', multiLine: true), '')
      .replaceAll(RegExp(r'[*~`]'), '')
      .replaceAll('\n', ' ')
      .trim();

  @override
  Widget build(BuildContext context) {
    return Container(
      color: P.list,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 22, 20, 0),
            child: Row(children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: serif.copyWith(
                            fontSize: 24,
                            fontWeight: FontWeight.w700,
                            color: P.ink)),
                    const SizedBox(height: 4),
                    Text('${notes.length} notas',
                        style:
                            const TextStyle(fontSize: 12, color: P.muted)),
                  ],
                ),
              ),
              if (onQuery == null)
                Material(
                  color: P.blue,
                  borderRadius: BorderRadius.circular(10),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: onNew,
                    child: const SizedBox(
                      width: 52,
                      height: 34,
                      child: Icon(Icons.add_rounded,
                          color: Colors.white, size: 22),
                    ),
                  ),
                ),
            ]),
          ),
          if (onQuery != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
              child: TextField(
                onChanged: onQuery,
                decoration: const InputDecoration(
                  hintText: 'Buscar em todas as notas...',
                  prefixIcon: Icon(Icons.search_rounded, size: 20),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
            child: Wrap(spacing: 6, children: [
              _chip('Recentes', ListMode.recent),
              _chip('A–Z', ListMode.alpha),
              _chip('Favoritas', ListMode.favorites),
            ]),
          ),
          Expanded(
            child: notes.isEmpty
                ? const Center(
                    child: Text('Nenhuma nota aqui.',
                        style: TextStyle(color: P.faint)))
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(14, 4, 14, 80),
                    itemCount: notes.length,
                    itemBuilder: (_, i) => _card(notes[i]),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, ListMode m) {
    final on = mode == m;
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => onMode(m),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        decoration: BoxDecoration(
          color: on ? P.blueSoft : Colors.transparent,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Text(label,
            style: TextStyle(
                fontSize: 12,
                fontWeight: on ? FontWeight.w700 : FontWeight.w500,
                color: on ? P.blue : P.muted)),
      ),
    );
  }

  Widget _card(Note n) {
    final active = n.id == selectedId;
    final nb = c.settings.find(n.notebook);
    final snippet = _snippet(n.content);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => onSelect(n),
        child: Container(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 14),
          decoration: BoxDecoration(
            color: active ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: active ? P.blueLine : Colors.transparent),
            boxShadow: active
                ? const [
                    BoxShadow(
                        color: Color(0x142F6BFF),
                        blurRadius: 14,
                        offset: Offset(0, 4))
                  ]
                : null,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Expanded(
                  child: Text(n.title.isEmpty ? 'Sem título' : n.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: serif.copyWith(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: P.ink)),
                ),
                if (n.favorite)
                  const Icon(Icons.star_rounded, size: 16, color: P.star),
              ]),
              const SizedBox(height: 6),
              Text(snippet.isEmpty ? 'Nota vazia' : snippet,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                      fontSize: 12.5, height: 1.45, color: P.muted)),
              const SizedBox(height: 12),
              Row(children: [
                Text(_when(n.updatedAt),
                    style: const TextStyle(fontSize: 10.5, color: P.faint)),
                const SizedBox(width: 10),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                  decoration: BoxDecoration(
                    color: P.blueSoft,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                          color: nb == null ? P.faint : Color(nb.color),
                          shape: BoxShape.circle),
                    ),
                    const SizedBox(width: 5),
                    Text(n.notebook,
                        style: const TextStyle(
                            fontSize: 10, color: P.blueDark)),
                  ]),
                ),
                const Spacer(),
                if (n.attachments.isNotEmpty)
                  Row(children: [
                    const Icon(Icons.attach_file_rounded,
                        size: 13, color: P.faint),
                    Text('${n.attachments.length}',
                        style:
                            const TextStyle(fontSize: 10, color: P.faint)),
                  ]),
              ]),
            ],
          ),
        ),
      ),
    );
  }
}
