import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme.dart';

class PinPad extends StatefulWidget {
  const PinPad({
    super.key,
    required this.title,
    required this.subtitle,
    required this.onSubmit,
    this.onBiometric,
    this.length = 6,
  });

  final String title;
  final String subtitle;
  final int length;
  final Future<String?> Function(String pin) onSubmit;
  final VoidCallback? onBiometric;

  @override
  State<PinPad> createState() => _PinPadState();
}

class _PinPadState extends State<PinPad> {
  String _pin = '';
  String? _error;
  bool _busy = false;
  final _focus = FocusNode();

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  Future<void> _add(String d) async {
    if (_busy || _pin.length >= widget.length) return;
    setState(() {
      _pin += d;
      _error = null;
    });
    if (_pin.length == widget.length) {
      setState(() => _busy = true);
      final err = await widget.onSubmit(_pin);
      if (!mounted) return;
      setState(() {
        _busy = false;
        _error = err;
        if (err != null) _pin = '';
      });
      if (err == null) setState(() => _pin = '');
    }
  }

  void _back() {
    if (_busy || _pin.isEmpty) return;
    setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  @override
  Widget build(BuildContext context) {
    return KeyboardListener(
      focusNode: _focus,
      autofocus: true,
      onKeyEvent: (e) {
        if (e is! KeyDownEvent) return;
        final ch = e.character;
        if (ch != null && RegExp(r'^[0-9]$').hasMatch(ch)) _add(ch);
        if (e.logicalKey == LogicalKeyboardKey.backspace) _back();
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(widget.title,
              style: serif.copyWith(
                  fontSize: 26, fontWeight: FontWeight.w700, color: P.ink)),
          const SizedBox(height: 8),
          Text(widget.subtitle,
              textAlign: TextAlign.center,
              style: const TextStyle(color: P.muted, fontSize: 13)),
          const SizedBox(height: 28),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < widget.length; i++)
                AnimatedContainer(
                  duration: const Duration(milliseconds: 120),
                  margin: const EdgeInsets.symmetric(horizontal: 7),
                  width: 14,
                  height: 14,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: i < _pin.length ? P.blue : Colors.transparent,
                    border: Border.all(
                        color: i < _pin.length ? P.blue : P.blueLine, width: 2),
                  ),
                ),
            ],
          ),
          SizedBox(
            height: 36,
            child: Center(
              child: Text(_error ?? '',
                  style: const TextStyle(color: P.red, fontSize: 12)),
            ),
          ),
          for (final row in const [
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
          ])
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [for (final d in row) _key(d)],
            ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              widget.onBiometric == null
                  ? const SizedBox(width: 88, height: 72)
                  : _icon(Icons.fingerprint_rounded, widget.onBiometric!),
              _key('0'),
              _icon(Icons.backspace_outlined, _back),
            ],
          ),
        ],
      ),
    );
  }

  Widget _key(String d) => SizedBox(
        width: 88,
        height: 72,
        child: Center(
          child: Material(
            color: P.blueSoft,
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: () => _add(d),
              child: SizedBox(
                width: 62,
                height: 62,
                child: Center(
                  child: Text(d,
                      style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w500,
                          color: P.ink)),
                ),
              ),
            ),
          ),
        ),
      );

  Widget _icon(IconData icon, VoidCallback onTap) => SizedBox(
        width: 88,
        height: 72,
        child: Center(
          child: IconButton(
            iconSize: 28,
            color: P.blue,
            onPressed: onTap,
            icon: Icon(icon),
          ),
        ),
      );
}
