#!/usr/bin/env bash
# Gera as pastas de plataforma (android/windows/web) e aplica os ajustes do Memorium.
set -euo pipefail

# Sempre gera as três plataformas, mesmo quando o job pede só uma:
# a configuração de ícones do pubspec.yaml cobre android/web/windows e o
# flutter_launcher_icons quebra com PathNotFoundException
# (android/app/src/main/AndroidManifest.xml) se a pasta android/ não existir.
# Foi isso que derrubou os jobs web e windows no GitHub Actions.
PLATFORMS="web,android,windows"

flutter create . --project-name memorium --org app.memorium \
  --description "Memorium - notas sincronizadas com o Google" \
  --platforms="$PLATFORMS"
rm -rf test

if [[ "$PLATFORMS" == *android* ]]; then
  MANIFEST=android/app/src/main/AndroidManifest.xml
  sed -i 's#android:label="memorium"#android:label="Memorium"#' "$MANIFEST"
  if ! grep -q "USE_BIOMETRIC" "$MANIFEST"; then
    sed -i 's#<application#<uses-permission android:name="android.permission.INTERNET"/>\n    <uses-permission android:name="android.permission.USE_BIOMETRIC"/>\n    <uses-permission android:name="android.permission.USE_FINGERPRINT"/>\n    <application#' "$MANIFEST"
  fi

  KDIR=android/app/src/main/kotlin/app/memorium/memorium
  mkdir -p "$KDIR"
  cat > "$KDIR/MainActivity.kt" <<'EOF'
package app.memorium.memorium

import io.flutter.embedding.android.FlutterFragmentActivity

class MainActivity : FlutterFragmentActivity()
EOF

  # No job windows o comando pode ser só "python"; nos jobs Linux, python3.
  if command -v python3 >/dev/null 2>&1; then
    python3 tools/patch_android.py
  else
    python tools/patch_android.py
  fi
fi

if [[ "$PLATFORMS" == *windows* ]]; then
  sed -i 's/L"memorium"/L"Memorium"/' windows/runner/main.cpp || true
  # MSVC 14.52 (VS2026, runner windows-latest atual) recusa /await +
  # <experimental/coroutine> (STL1011), que o local_auth_windows ainda usa.
  if ! grep -q "_SILENCE_EXPERIMENTAL_COROUTINE" windows/CMakeLists.txt; then
    # Precisa entrar ANTES do include(flutter/generated_plugins.cmake),
    # senao os alvos dos plugins ja foram criados sem a definicao.
    sed -i 's|^cmake_policy(.*|&\nadd_compile_definitions(_SILENCE_EXPERIMENTAL_COROUTINE_DEPRECATION_WARNINGS)|' windows/CMakeLists.txt
  fi
fi

if [[ "$PLATFORMS" == *web* ]]; then
  sed -i 's#<title>memorium</title>#<title>Memorium</title>#' web/index.html || true
fi
