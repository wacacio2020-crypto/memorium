import 'package:flutter/material.dart';

class P {
  static const blue = Color(0xFF2F6BFF);
  static const blueDark = Color(0xFF1F54E0);
  static const blueSoft = Color(0xFFEAF1FF);
  static const blueLine = Color(0xFFCFE0FF);
  static const ink = Color(0xFF16213A);
  static const body = Color(0xFF3B4558);
  static const muted = Color(0xFF7A8499);
  static const faint = Color(0xFFA9B1C2);
  static const line = Color(0xFFE6EAF2);
  static const sidebar = Color(0xFFF6F8FC);
  static const list = Color(0xFFFBFCFE);
  static const white = Colors.white;
  static const green = Color(0xFF1E9E72);
  static const red = Color(0xFFD64545);
  static const star = Color(0xFFF5B301);
}

const serif = TextStyle(
  fontFamily: 'Georgia',
  fontFamilyFallback: ['Noto Serif', 'Times New Roman', 'serif'],
);

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: P.blue,
    primary: P.blue,
    surface: Colors.white,
    brightness: Brightness.light,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: Colors.white,
    dividerColor: P.line,
    splashFactory: InkRipple.splashFactory,
    textTheme: const TextTheme(
      bodyMedium: TextStyle(color: P.body, fontSize: 14, height: 1.5),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: P.blue,
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      isDense: true,
      filled: true,
      fillColor: P.sidebar,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide.none,
      ),
    ),
  );
}
