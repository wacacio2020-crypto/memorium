import 'package:flutter/material.dart';

/// Identidade Memorium (ícone "Moderno 1"): fundo quase preto, painéis de
/// vidro translúcido e gradiente índigo -> ciano nos destaques.
class P {
  static const blue = Color(0xFF6366F1); // índigo
  static const cyan = Color(0xFF22D3EE); // ciano
  static const blueDark = Color(0xFFA5B4FC); // índigo claro (texto sobre escuro)
  static const blueSoft = Color(0xFF1E1B4B); // índigo profundo translúcido
  static const blueLine = Color(0xFF3730A3);
  static const ink = Color(0xFFF4F6FF);
  static const body = Color(0xFFC7CBDD);
  static const muted = Color(0xFF9AA3B8);
  static const faint = Color(0xFF6B7288);
  static const line = Color(0xFF23263A);
  static const bg = Color(0xFF070A18); // quase preto azulado
  static const sidebar = Color(0xFF0B0D1A);
  static const list = Color(0xFF0E101E);
  static const panel = Color(0xFF151827); // vidro sobre o fundo
  static const white = Colors.white;
  static const green = Color(0xFF34D399);
  static const red = Color(0xFFF87171);
  static const star = Color(0xFFFBBF24);

  static const gradient = LinearGradient(
    colors: [blue, cyan],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

const serif = TextStyle(
  fontFamily: 'Georgia',
  fontFamilyFallback: ['Noto Serif', 'Times New Roman', 'serif'],
);

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: P.blue,
    primary: P.blue,
    secondary: P.cyan,
    surface: P.panel,
    brightness: Brightness.dark,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: P.bg,
    canvasColor: P.bg,
    dividerColor: P.line,
    splashFactory: InkRipple.splashFactory,
    textTheme: const TextTheme(
      bodyMedium: TextStyle(color: P.body, fontSize: 14, height: 1.5),
      bodyLarge: TextStyle(color: P.body),
      titleLarge: TextStyle(color: P.ink),
      titleMedium: TextStyle(color: P.ink),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: P.bg,
      foregroundColor: P.ink,
      scrolledUnderElevation: 0,
    ),
    dialogTheme: const DialogThemeData(backgroundColor: P.panel),
    popupMenuTheme: const PopupMenuThemeData(color: P.panel),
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
      fillColor: P.panel,
      hintStyle: const TextStyle(color: P.faint),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide.none,
      ),
    ),
  );
}
