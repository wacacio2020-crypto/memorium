import 'package:flutter/material.dart';

import '../core/theme.dart';

class AppLogo extends StatelessWidget {
  const AppLogo({super.key, this.size = 32});
  final double size;

  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(size * .26),
        child: Image.asset('assets/icon/icon.png', width: size, height: size),
      );
}

class Avatar extends StatelessWidget {
  const Avatar({super.key, required this.label, this.size = 34, this.url});
  final String label;
  final double size;
  final String? url;

  @override
  Widget build(BuildContext context) {
    final initial = label.trim().isEmpty ? '?' : label.trim()[0].toUpperCase();
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: P.blueSoft,
      foregroundImage: url == null ? null : NetworkImage(url!),
      child: Text(initial,
          style: TextStyle(
              color: P.blue,
              fontWeight: FontWeight.w700,
              fontSize: size * .4)),
    );
  }
}

String formatBytes(int b) {
  if (b < 1024) return '$b B';
  if (b < 1024 * 1024) return '${(b / 1024).toStringAsFixed(0)} KB';
  if (b < 1024 * 1024 * 1024) {
    return '${(b / 1024 / 1024).toStringAsFixed(1).replaceAll('.', ',')} MB';
  }
  return '${(b / 1024 / 1024 / 1024).toStringAsFixed(1).replaceAll('.', ',')} GB';
}
