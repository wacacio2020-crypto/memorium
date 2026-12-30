#!/usr/bin/env bash
# Gera as pastas de plataforma (android/windows/web) e aplica os ajustes do Memorium.
set -euo pipefail

PLATFORMS="${1:-web,android,windows}"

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

  python3 tools/patch_android.py
fi

if [[ "$PLATFORMS" == *windows* ]]; then
  sed -i 's/L"memorium"/L"Memorium"/' windows/runner/main.cpp || true
fi

if [[ "$PLATFORMS" == *web* ]]; then
  sed -i 's#<title>memorium</title>#<title>Memorium</title>#' web/index.html || true
fi
