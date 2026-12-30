import 'package:flutter/material.dart';

import '../core/theme.dart';
import '../data/note.dart';
import '../state/app_controller.dart';
import 'editor_pane.dart';
import 'note_list.dart';
import 'settings_page.dart';
import 'sidebar.dart';
import 'widgets.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key, required this.controller});

  final AppController controller;

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final _scaffold = GlobalKey<ScaffoldState>();
  Section _section = Section.all;
  ListMode _mode = ListMode.recent;
  String? _notebook;
  String? _tag;
  String? _selectedId;
  String _query = '';

  AppController get c => widget.controller;

  bool _isToday(DateTime d) {
    final l = d.toLocal();
    final n = DateTime.now();
    return l.year == n.year && l.month == n.month && l.day == n.day;
  }

  List<Note> _filter(List<Note> all) {
    final q = _query.toLowerCase();
    final out = all.where((n) {
      if (_section == Section.trash) return n.deleted;
      if (n.deleted) return false;
      if (_section == Section.favorites && !n.favorite) return false;
      if (_mode == ListMode.favorites && !n.favorite) return false;
      if (_section == Section.today && !_isToday(n.updatedAt)) return false;
      if (_notebook != null && n.notebook != _notebook) return false;
      if (_tag != null && !n.tags.contains(_tag)) return false;
      if (q.isNotEmpty &&
          !('${n.title} ${n.content} ${n.tags.join(' ')}'
              .toLowerCase()
              .contains(q))) {
        return false;
      }
      return true;
    }).toList();
    if (_mode == ListMode.alpha) {
      out.sort((a, b) => a.title.toLowerCase().compareTo(b.title.toLowerCase()));
    }
    return out;
  }

  String get _title {
    if (_notebook != null) return _notebook!;
    if (_tag != null) return '# $_tag';
    return switch (_section) {
      Section.all => 'Todas as notas',
      Section.today => 'Hoje',
      Section.favorites => 'Favoritas',
      Section.trash => 'Lixeira',
    };
  }

  void _setSection(Section s) {
    setState(() {
      _section = s;
      _notebook = null;
      _tag = null;
    });
    _closeDrawer();
  }

  void _closeDrawer() {
    if (_scaffold.currentState?.isDrawerOpen ?? false) {
      Navigator.of(context).pop();
    }
  }

  Future<void> _newNote(bool pushRoute) async {
    final nb = _notebook ??
        (c.settings.notebooks.isNotEmpty
            ? c.settings.notebooks.first.name
            : 'Ideias');
    final note = await c.repo.create(notebook: nb);
    setState(() {
      _selectedId = note.id;
      if (_section == Section.trash) _section = Section.all;
    });
    if (pushRoute && mounted) _openRoute(note);
  }

  void _openRoute(Note n) {
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => Scaffold(
        appBar: AppBar(
          backgroundColor: Colors.white,
          scrolledUnderElevation: 0,
        ),
        body: EditorPane(key: ValueKey(n.id), c: c, note: n),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: c,
      builder: (context, _) => StreamBuilder<List<Note>>(
        stream: c.repo.watchAll(),
        builder: (context, snap) {
          final all = snap.data ?? const <Note>[];
          final notes = _filter(all);
          final live = all.where((n) => !n.deleted).toList();
          Note? selected;
          for (final n in all) {
            if (n.id == _selectedId) selected = n;
          }
          return LayoutBuilder(builder: (context, box) {
            final w = box.maxWidth;
            final full = w >= 1100;
            final twoPane = w >= 720;

            final sidebar = Sidebar(
              c: c,
              notes: live,
              trashCount: all.where((n) => n.deleted).length,
              section: _section,
              notebook: _notebook,
              tag: _tag,
              onSection: _setSection,
              onNotebook: (b) {
                setState(() {
                  _section = Section.all;
                  _tag = null;
                  _notebook = b;
                });
                _closeDrawer();
              },
              onTag: (t) {
                setState(() {
                  _section = Section.all;
                  _notebook = null;
                  _tag = t;
                });
                _closeDrawer();
              },
            );

            final list = NoteList(
              c: c,
              title: _title,
              notes: notes,
              selectedId: _selectedId,
              mode: _mode,
              onMode: (m) => setState(() => _mode = m),
              onNew: () => _newNote(!twoPane),
              onQuery: twoPane ? null : (q) => setState(() => _query = q),
              onSelect: (n) {
                setState(() => _selectedId = n.id);
                if (!twoPane) _openRoute(n);
              },
            );

            final editor = selected == null
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const AppLogo(size: 64),
                        const SizedBox(height: 16),
                        Text('Selecione ou crie uma nota',
                            style: serif.copyWith(
                                fontSize: 18, color: P.muted)),
                      ],
                    ),
                  )
                : EditorPane(key: ValueKey(selected.id), c: c, note: selected);

            return Scaffold(
              key: _scaffold,
              drawer: full
                  ? null
                  : Drawer(
                      width: 300,
                      backgroundColor: P.sidebar,
                      child: SafeArea(child: sidebar),
                    ),
              floatingActionButton: twoPane
                  ? null
                  : FloatingActionButton(
                      backgroundColor: P.blue,
                      foregroundColor: Colors.white,
                      onPressed: () => _newNote(true),
                      child: const Icon(Icons.add_rounded, size: 28),
                    ),
              body: SafeArea(
                child: Column(children: [
                  _topBar(full, twoPane),
                  const Divider(height: 1),
                  Expanded(
                    child: Row(children: [
                      if (full) ...[
                        SizedBox(width: 280, child: sidebar),
                        const VerticalDivider(width: 1),
                      ],
                      if (twoPane) ...[
                        SizedBox(width: 400, child: list),
                        const VerticalDivider(width: 1),
                        Expanded(child: editor),
                      ] else
                        Expanded(child: list),
                    ]),
                  ),
                ]),
              ),
            );
          });
        },
      ),
    );
  }

  Widget _topBar(bool full, bool twoPane) {
    return Container(
      height: 64,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(children: [
        if (!full)
          IconButton(
            onPressed: () => _scaffold.currentState?.openDrawer(),
            icon: const Icon(Icons.menu_rounded, color: P.body),
          ),
        const AppLogo(size: 34),
        const SizedBox(width: 12),
        Text('Memorium',
            style: serif.copyWith(
                fontSize: 21, fontWeight: FontWeight.w700, color: P.ink)),
        if (twoPane) ...[
          const SizedBox(width: 48),
          Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: TextField(
                  onChanged: (q) => setState(() => _query = q),
                  decoration: const InputDecoration(
                    hintText: 'Buscar em todas as notas...',
                    prefixIcon: Icon(Icons.search_rounded, size: 20),
                  ),
                ),
              ),
            ),
          ),
        ] else
          const Spacer(),
        _syncChip(),
        const SizedBox(width: 8),
        PopupMenuButton<String>(
          tooltip: 'Conta',
          offset: const Offset(0, 44),
          onSelected: (v) {
            if (v == 'settings') {
              Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => SettingsPage(c: c)));
            } else if (v == 'lock') {
              c.lock.lockNow();
            } else if (v == 'sync') {
              c.syncNow();
            }
          },
          itemBuilder: (_) => [
            const PopupMenuItem(
                value: 'settings', child: Text('Configurações')),
            const PopupMenuItem(value: 'sync', child: Text('Sincronizar agora')),
            if (c.lock.enabled)
              const PopupMenuItem(value: 'lock', child: Text('Bloquear agora')),
          ],
          child: Avatar(
              label: c.profile?.name ?? 'M',
              url: c.profile?.picture,
              size: 36),
        ),
      ]),
    );
  }

  Widget _syncChip() {
    late String label;
    late Color color;
    late IconData icon;
    VoidCallback? onTap;
    switch (c.sync) {
      case SyncState.signedOut:
        label = 'Entrar para sincronizar';
        color = P.blue;
        icon = Icons.cloud_off_rounded;
        onTap = _signIn;
      case SyncState.syncing:
        label = 'Sincronizando...';
        color = P.muted;
        icon = Icons.sync_rounded;
      case SyncState.synced:
        label = 'Tudo sincronizado';
        color = P.green;
        icon = Icons.cloud_done_rounded;
        onTap = c.syncNow;
      case SyncState.needsLogin:
        label = 'Reconectar';
        color = P.red;
        icon = Icons.cloud_off_rounded;
        onTap = _signIn;
      case SyncState.error:
        label = 'Erro ao sincronizar';
        color = P.red;
        icon = Icons.error_outline_rounded;
        onTap = c.syncNow;
    }
    final narrow = MediaQuery.of(context).size.width < 520;
    return Tooltip(
      message: c.syncError ?? label,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 18, color: color),
            if (!narrow) ...[
              const SizedBox(width: 6),
              Text(label,
                  style: TextStyle(
                      fontSize: 12.5,
                      color: color,
                      fontWeight: FontWeight.w600)),
            ],
          ]),
        ),
      ),
    );
  }

  Future<void> _signIn() async {
    final m = ScaffoldMessenger.of(context);
    try {
      await c.signIn();
    } catch (e) {
      m.showSnackBar(SnackBar(content: Text('Não foi possível entrar: $e')));
    }
  }
}
