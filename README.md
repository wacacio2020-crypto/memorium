# Memorium

Aplicativo de notas no estilo UpNote, em **branco e azul**, para **Web (PWA)**, **Android (APK)** e **Windows 11 (instalador .exe)**, com um único código Flutter.

## Recursos

- Layout de três painéis: barra lateral, lista de notas e editor.
- Cadernos coloridos, tags, favoritas, lixeira, busca e checklist.
- Editor com formatação (negrito, itálico, títulos, listas, checklist, destaque) e modo Visualizar.
- **Sincronização pelo Google**: notas, cadernos e anexos viajam pelo seu Google Drive (pasta oculta do app), sem servidor próprio.
- **Anexos grandes** enviados ao Google Drive com upload resumível (pasta `Memorium`).
- **Bloqueio por PIN** (PBKDF2) e **biometria** (Android e Windows Hello).
- Funciona offline; sincroniza quando houver conexão.

## Tudo no GitHub

O workflow `.github/workflows/build.yml` faz, a cada push na `main`:

| Saída | Onde aparece |
|---|---|
| Web | GitHub Pages |
| APK | Artefato `Memorium-android-apk` |
| Instalador Windows | Artefato `Memorium-windows-setup` |

Ao criar uma tag (`git tag v1.0.0 && git push --tags`), o APK e o `Memorium-Setup.exe` são anexados a uma **Release**.

## Como começar

1. Siga [docs/CONFIGURAR_GOOGLE.md](docs/CONFIGURAR_GOOGLE.md) (Google Cloud, 10 minutos).
2. Cadastre os *secrets* no GitHub.
3. Em **Settings → Pages**, escolha **GitHub Actions** como fonte.
4. Faça push na `main`.

## Rodar localmente

```bash
bash tools/prepare_platforms.sh web
flutter pub get
dart run flutter_launcher_icons
flutter run -d chrome --dart-define=GOOGLE_WEB_CLIENT_ID=SEU_ID
```

As pastas `android/`, `windows/` e `web/` são geradas pelo script e não ficam no repositório.

