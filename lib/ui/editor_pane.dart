import 'dart:async';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/theme.dart';
import '../data/note.dart';
import '../state/app_controller.dart';
import 'markdown_view.dart';
import 'widgets.dart';

class EditorPane extends StatefulWidget {
  const EditorPane({super.key, required this.c, required this.note});

  final AppController c;
  final Note note;

  @override
  State<EditorPane> createState() => _EditorPaneState();
}

class _EditorPaneState extends State<EditorPane> {
  late final TextEditingController _title;
  late final TextEditingController _content;
  late Note _current;
  Timer? _debounce;
  bool _saved = true;
  bool _preview = false;
  double? _progress;
  String? _uploading;

  @override
  void initState() {
    super.initState();
    _current = widget.note;
    _title = TextEditingController(text: _current.title);
    _content = TextEditingController(text: _current.content);
  }

  @override
  void didUpdateWidget(covariant EditorPane old) {
    super.didUpdateWidget(old);
    final n = widget.note;
    if (n.id == _current.id &&
        _saved &&
        n.updatedAt.isAfter(_current.updatedAt)) {
      _current = n;
      _title.text = n.title;
      _content.text = n.content;
    }
  }

  @override
  void dispose() {
    if (!_saved) _flush();
    _debounce?.cancel();
    _title.dispose();
    _content.dispose();
    super.dispose();
  }

  void _onChanged() {
    setState(() => _saved = false);
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 600), _flush);
  }

  Future<void> _flush() async {
    _debounce?.cancel();
    _current = _current.copyWith(title: _title.text, content: _content.text);
    await widget.c.repo.update(_current);
    if (mounted) setState(() => _saved = true);
  }

  Future<void> _patch(Note n) async {
    _current = n;
    await widget.c.repo.update(n);
    if (mounted) setState(() {});
  }

  void _wrap(String l, [String? r]) {
    r ??= l;
    final s = _content.selection;
    final text = _content.text;
    final start = s.isValid ? s.start : text.length;
    final end = s.isValid ? s.end : text.length;
    final sel = text.substring(start, end);
    _content.value = TextEditingValue(
      text: text.replaceRange(start, end, '$l$sel$r'),
      selection: TextSelection(
          baseOffset: start + l.length, extentOffset: start + l.length + sel.length),
    );
    _onChanged();
  }

  void _prefix(String p) {
    final s = _content.selection;
    final text = _content.text;
    final pos = s.isValid ? s.start : text.length;
    final ls = pos <= 0 ? 0 : text.lastIndexOf('\n', pos - 1) + 1;
    _content.value = TextEditingValue(
      text: text.replaceRange(ls, ls, p),
      selection: TextSelection.collapsed(offset: pos + p.length),
    );
    _onChanged();
  }

  void _toggleLine(int i) {
    final lines = _content.text.split('\n');
    if (lines[i].startsWith('- [ ] ')) {
      lines[i] = '- [x] ${lines[i].substring(6)}';
    } else if (lines[i].startsWith('- [x] ')) {
      lines[i] = '- [ ] ${lines[i].substring(6)}';
    }
    _content.text = lines.join('\n');
    _onChanged();
  }

  Future<void> _attach() async {
    final svc = widget.c.attachments;
    final messenger = ScaffoldMessenger.of(context);
    if (svc == null) {
      messenger.showSnackBar(const SnackBar(
          content: Text('Entre com o Google para anexar arquivos ao Drive.')));
      return;
    }
    final res = await FilePicker.platform
        .pickFiles(withReadStream: true, withData: false);
    if (res == null || res.files.isEmpty) return;
    final file = res.files.first;
    setState(() {
      _uploading = file.name;
      _progress = 0;
    });
    try {
      final att = await svc.upload(file, onProgress: (p) {
        if (mounted) setState(() => _progress = p);
      });
      await _patch(_current.copyWith(
          attachments: [..._current.attachments, att]));
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text('Falha no envio: $e')));
    } finally {
      if (mounted) {
        setState(() {
          _uploading = null;
          _progress = null;
        });
      }
    }
  }

  Future<void> _removeAttachment(Attachment a) async {
    await widget.c.attachments?.delete(a.id);
    await _patch(_current.copyWith(
        attachments: _current.attachments.where((x) => x.id != a.id).toList()));
  }

  Future<void> _addTag() async {
    final ctrl = TextEditingController();
    final tag = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Nova tag'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration: const InputDecoration(hintText: 'ex.: estratégia'),
          onSubmitted: (v) => Navigator.pop(ctx, v),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Cancelar')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text),
              child: const Text('Adicionar')),
        ],
      ),
    );
    final t = tag?.trim().toLowerCase() ?? '';
    if (t.isEmpty || _current.tags.contains(t)) return;
    await _patch(_current.copyWith(tags: [..._current.tags, t]));
  }

  @override
  Widget build(BuildContext context) {
    final words = _content.text.trim().isEmpty
        ? 0
        : _content.text.trim().split(RegExp(r'\s+')).length;
    final mins = (words / 200).ceil().clamp(1, 999);
    final author = widget.c.profile?.name ?? 'Você';
    return Column(
      children: [
        _header(),
        const Divider(height: 1),
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(40, 28, 40, 40),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 820),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: _title,
                      onChanged: (_) => _onChanged(),
                      maxLines: null,
                      style: serif.copyWith(
                          fontSize: 38,
                          fontWeight: FontWeight.w700,
                          color: P.ink,
                          height: 1.2),
                      decoration: InputDecoration(
                        hintText: 'Título',
                        hintStyle: serif.copyWith(
                            fontSize: 38,
                            fontWeight: FontWeight.w700,
                            color: P.faint),
                        border: InputBorder.none,
                        filled: false,
                        contentPadding: EdgeInsets.zero,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(children: [
                      Avatar(
                          label: author,
                          size: 24,
                          url: widget.c.profile?.picture),
                      const SizedBox(width: 8),
                      Text(author,
                          style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: P.ink)),
                      Text(
                          '  ·  ${DateFormat("d 'de' MMM, HH:mm", 'pt_BR').format(_current.updatedAt.toLocal())}  ·  $mins min de leitura',
                          style:
                              const TextStyle(fontSize: 12, color: P.muted)),
                    ]),
                    const SizedBox(height: 14),
                    Wrap(spacing: 8, runSpacing: 8, children: [
                      for (final t in _current.tags)
                        InputChip(
                          label: Text('# $t',
                              style: const TextStyle(
                                  fontSize: 11, color: P.blueDark)),
                          backgroundColor: P.blueSoft,
                          side: BorderSide.none,
                          onDeleted: () => _patch(_current.copyWith(
                              tags:
                                  _current.tags.where((x) => x != t).toList())),
                        ),
                      ActionChip(
                        label: const Text('+ tag',
                            style: TextStyle(fontSize: 11, color: P.muted)),
                        backgroundColor: Colors.white,
                        side: const BorderSide(color: P.line),
                        onPressed: _addTag,
                      ),
                    ]),
                    const SizedBox(height: 18),
                    const Divider(height: 1),
                    _toolbar(),
                    const Divider(height: 1),
                    const SizedBox(height: 20),
                    if (_preview)
                      MarkdownView(text: _content.text, onToggle: _toggleLine)
                    else
                      ConstrainedBox(
                        constraints: const BoxConstraints(minHeight: 260),
                        child: TextField(
                          controller: _content,
                          onChanged: (_) => _onChanged(),
                          maxLines: null,
                          style: const TextStyle(
                              fontSize: 15, height: 1.7, color: P.body),
                          decoration: const InputDecoration(
                            hintText:
                                'Comece a escrever... use a barra acima para formatar.',
                            hintStyle: TextStyle(color: P.faint),
                            border: InputBorder.none,
                            filled: false,
                            contentPadding: EdgeInsets.zero,
                          ),
                        ),
                      ),
                    const SizedBox(height: 24),
                    ..._attachments(),
                    const SizedBox(height: 28),
                    Row(children: [
                      Icon(
                          _saved
                              ? Icons.check_circle_rounded
                              : Icons.sync_rounded,
                          size: 14,
                          color: _saved ? P.green : P.faint),
                      const SizedBox(width: 6),
                      Text(
                          _saved
                              ? 'Salvo automaticamente às ${DateFormat.Hm().format(_current.updatedAt.toLocal())}'
                              : 'Salvando...',
                          style:
                              const TextStyle(fontSize: 11, color: P.faint)),
                      const Spacer(),
                      Text('$words palavras',
                          style:
                              const TextStyle(fontSize: 11, color: P.faint)),
                    ]),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _header() {
    final nb = widget.c.settings.find(_current.notebook);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 10),
      child: Row(children: [
        PopupMenuButton<String>(
          tooltip: 'Mover para caderno',
          onSelected: (v) => _patch(_current.copyWith(notebook: v)),
          itemBuilder: (_) => [
            for (final n in widget.c.settings.notebooks)
              PopupMenuItem(
                value: n.name,
                child: Row(children: [
                  Container(
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                          color: Color(n.color),
                          borderRadius: BorderRadius.circular(3))),
                  const SizedBox(width: 10),
                  Text(n.name),
                ]),
              ),
          ],
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Container(
                width: 10,
                height: 10,
                decoration: BoxDecoration(
                    color: nb == null ? P.faint : Color(nb.color),
                    borderRadius: BorderRadius.circular(3))),
            const SizedBox(width: 8),
            Text(_current.notebook,
                style: const TextStyle(fontSize: 12, color: P.muted)),
            const Icon(Icons.expand_more_rounded, size: 16, color: P.faint),
          ]),
        ),
        const Spacer(),
        SegmentedButton<bool>(
          showSelectedIcon: false,
          style: SegmentedButton.styleFrom(
            visualDensity: VisualDensity.compact,
            selectedBackgroundColor: P.blueSoft,
            selectedForegroundColor: P.blue,
            foregroundColor: P.muted,
            side: const BorderSide(color: P.line),
          ),
          segments: const [
            ButtonSegment(value: false, label: Text('Editar')),
            ButtonSegment(value: true, label: Text('Visualizar')),
          ],
          selected: {_preview},
          onSelectionChanged: (s) => setState(() => _preview = s.first),
        ),
        const SizedBox(width: 8),
        IconButton(
          tooltip: 'Favoritar',
          onPressed: () =>
              _patch(_current.copyWith(favorite: !_current.favorite)),
          icon: Icon(
              _current.favorite ? Icons.star_rounded : Icons.star_border_rounded,
              color: _current.favorite ? P.star : P.muted),
        ),
        if (_current.deleted)
          TextButton(
            onPressed: () => widget.c.deleteForever(_current.id),
            child: const Text('Excluir de vez',
                style: TextStyle(color: P.red)),
          ),
        IconButton(
          tooltip: _current.deleted ? 'Restaurar' : 'Mover para a lixeira',
          onPressed: () =>
              _patch(_current.copyWith(deleted: !_current.deleted)),
          icon: Icon(
              _current.deleted
                  ? Icons.restore_from_trash_rounded
                  : Icons.delete_outline_rounded,
              color: P.muted),
        ),
        FilledButton(
          onPressed: _saved ? null : _flush,
          style: FilledButton.styleFrom(
              padding:
                  const EdgeInsets.symmetric(horizontal: 18, vertical: 10)),
          child: Text(_saved ? 'Salvo' : 'Salvar'),
        ),
      ]),
    );
  }

  Widget _toolbar() {
    Widget b(Widget child, String tip, VoidCallback f) => Tooltip(
          message: tip,
          child: InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: _preview ? null : f,
            child: SizedBox(
                width: 38, height: 36, child: Center(child: child)),
          ),
        );
    const t = TextStyle(
        fontSize: 14, fontWeight: FontWeight.w700, color: P.body);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(children: [
        b(const Text('B', style: t), 'Negrito', () => _wrap('**')),
        b(const Text('I',
            style: TextStyle(
                fontSize: 14,
                fontStyle: FontStyle.italic,
                fontWeight: FontWeight.w600,
                color: P.body)), 'Itálico', () => _wrap('*')),
        b(const Text('S',
            style: TextStyle(
                fontSize: 14,
                decoration: TextDecoration.lineThrough,
                color: P.body)), 'Tachado', () => _wrap('~~')),
        b(const Text('H1', style: t), 'Título', () => _prefix('# ')),
        b(const Text('H2', style: t), 'Subtítulo', () => _prefix('## ')),
        b(const Icon(Icons.format_list_bulleted_rounded, size: 19, color: P.body),
            'Lista', () => _prefix('- ')),
        b(const Icon(Icons.check_box_outlined, size: 19, color: P.body),
            'Checklist', () => _prefix('- [ ] ')),
        b(const Icon(Icons.format_quote_rounded, size: 20, color: P.body),
            'Destaque', () => _prefix('> ')),
        b(const Icon(Icons.code_rounded, size: 19, color: P.body), 'Código',
            () => _wrap('`')),
        Container(
            width: 1,
            height: 20,
            margin: const EdgeInsets.symmetric(horizontal: 6),
            color: P.line),
        b(const Icon(Icons.attach_file_rounded, size: 19, color: P.blue),
            'Anexar ao Google Drive', _attach),
      ]),
    );
  }

  List<Widget> _attachments() {
    final list = _current.attachments;
    if (list.isEmpty && _uploading == null) return const [];
    return [
      const Text('ANEXOS',
          style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: .8,
              color: P.faint)),
      const SizedBox(height: 10),
      Wrap(spacing: 12, runSpacing: 12, children: [
        for (final a in list) _attachmentCard(a),
        if (_uploading != null)
          Container(
            width: 330,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              border: Border.all(color: P.blueLine),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Enviando $_uploading',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12, color: P.ink)),
                const SizedBox(height: 10),
                LinearProgressIndicator(
                    value: _progress,
                    color: P.blue,
                    backgroundColor: P.blueSoft),
              ],
            ),
          ),
      ]),
    ];
  }

  Widget _attachmentCard(Attachment a) {
    final ext = a.name.contains('.')
        ? a.name.split('.').last.toUpperCase()
        : 'ARQ';
    return Container(
      width: 330,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: P.line),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(children: [
        Container(
          width: 44,
          height: 52,
          decoration: BoxDecoration(
              color: P.blueSoft, borderRadius: BorderRadius.circular(8)),
          child: Center(
              child: Text(ext.length > 4 ? ext.substring(0, 4) : ext,
                  style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: P.blue))),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(a.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                      fontSize: 13, fontWeight: FontWeight.w700, color: P.ink)),
              const SizedBox(height: 2),
              Text('${formatBytes(a.size)}  ·  Google Drive',
                  style: const TextStyle(fontSize: 11, color: P.muted)),
              const SizedBox(height: 4),
              InkWell(
                onTap: () => launchUrl(Uri.parse(a.link),
                    mode: LaunchMode.externalApplication),
                child: const Text('Abrir arquivo',
                    style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: P.blue)),
              ),
            ],
          ),
        ),
        IconButton(
          tooltip: 'Remover anexo',
          onPressed: () => _removeAttachment(a),
          icon: const Icon(Icons.close_rounded, size: 18, color: P.faint),
        ),
      ]),
    );
  }
}
