import 'package:flutter/material.dart';

import '../core/theme.dart';

class MarkdownView extends StatelessWidget {
  const MarkdownView({super.key, required this.text, required this.onToggle});

  final String text;
  final void Function(int lineIndex) onToggle;

  static final _inline = RegExp(r'(\*\*(.+?)\*\*|~~(.+?)~~|\*(.+?)\*|`(.+?)`)');

  List<InlineSpan> _spans(String s, TextStyle base) {
    final out = <InlineSpan>[];
    var last = 0;
    for (final m in _inline.allMatches(s)) {
      if (m.start > last) {
        out.add(TextSpan(text: s.substring(last, m.start), style: base));
      }
      if (m.group(2) != null) {
        out.add(TextSpan(
            text: m.group(2),
            style: base.copyWith(fontWeight: FontWeight.w700, color: P.ink)));
      } else if (m.group(3) != null) {
        out.add(TextSpan(
            text: m.group(3),
            style: base.copyWith(decoration: TextDecoration.lineThrough)));
      } else if (m.group(4) != null) {
        out.add(TextSpan(
            text: m.group(4),
            style: base.copyWith(fontStyle: FontStyle.italic)));
      } else {
        out.add(TextSpan(
            text: m.group(5),
            style: base.copyWith(
                fontFamily: 'Consolas',
                backgroundColor: P.blueSoft,
                color: P.blueDark)));
      }
      last = m.end;
    }
    if (last < s.length) out.add(TextSpan(text: s.substring(last), style: base));
    return out;
  }

  @override
  Widget build(BuildContext context) {
    const body = TextStyle(fontSize: 15, height: 1.7, color: P.body);
    final lines = text.split('\n');
    final children = <Widget>[];
    for (var i = 0; i < lines.length; i++) {
      final l = lines[i];
      if (l.trim().isEmpty) {
        children.add(const SizedBox(height: 12));
      } else if (l.startsWith('## ')) {
        children.add(Padding(
          padding: const EdgeInsets.only(top: 8, bottom: 2),
          child: Text.rich(TextSpan(
              children: _spans(
                  l.substring(3),
                  serif.copyWith(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      color: P.ink)))),
        ));
      } else if (l.startsWith('# ')) {
        children.add(Padding(
          padding: const EdgeInsets.only(top: 10, bottom: 4),
          child: Text.rich(TextSpan(
              children: _spans(
                  l.substring(2),
                  serif.copyWith(
                      fontSize: 26,
                      fontWeight: FontWeight.w700,
                      color: P.ink)))),
        ));
      } else if (l.startsWith('- [ ] ') || l.startsWith('- [x] ')) {
        final done = l.startsWith('- [x] ');
        children.add(InkWell(
          onTap: () => onToggle(i),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(children: [
              Container(
                width: 18,
                height: 18,
                decoration: BoxDecoration(
                  color: done ? P.blue : Colors.white,
                  borderRadius: BorderRadius.circular(5),
                  border: Border.all(color: done ? P.blue : P.faint, width: 1.5),
                ),
                child: done
                    ? const Icon(Icons.check, size: 13, color: Colors.white)
                    : null,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text.rich(TextSpan(
                    children: _spans(
                        l.substring(6),
                        body.copyWith(
                            color: done ? P.muted : P.body,
                            decoration:
                                done ? TextDecoration.lineThrough : null)))),
              ),
            ]),
          ),
        ));
      } else if (l.startsWith('- ')) {
        children.add(Padding(
          padding: const EdgeInsets.symmetric(vertical: 2),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Padding(
              padding: EdgeInsets.only(top: 11, right: 12, left: 4),
              child: CircleAvatar(radius: 3, backgroundColor: P.blue),
            ),
            Expanded(
                child:
                    Text.rich(TextSpan(children: _spans(l.substring(2), body)))),
          ]),
        ));
      } else if (l.startsWith('> ')) {
        children.add(Container(
          margin: const EdgeInsets.symmetric(vertical: 6),
          padding: const EdgeInsets.all(16),
          decoration: const BoxDecoration(
            color: P.blueSoft,
            border: Border(left: BorderSide(color: P.blue, width: 4)),
            borderRadius: BorderRadius.horizontal(right: Radius.circular(10)),
          ),
          child: Text.rich(TextSpan(children: _spans(l.substring(2), body))),
        ));
      } else if (l.trim() == '---') {
        children.add(const Padding(
          padding: EdgeInsets.symmetric(vertical: 12),
          child: Divider(height: 1),
        ));
      } else {
        children.add(Text.rich(TextSpan(children: _spans(l, body))));
      }
    }
    return Column(
        crossAxisAlignment: CrossAxisAlignment.start, children: children);
  }
}
