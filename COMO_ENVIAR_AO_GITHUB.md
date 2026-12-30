# Enviar o Memorium ao GitHub

```bash
git init
git add .
git commit -m "Memorium 1.0"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/memorium.git
git push -u origin main
```

Depois configure os secrets (veja `docs/CONFIGURAR_GOOGLE.md`) e ative **Settings → Pages → GitHub Actions**.
