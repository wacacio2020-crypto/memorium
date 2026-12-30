# Memorium (React)

Aplicativo de notas no estilo UpNote reescrito em **React + TypeScript + Vite + Tailwind CSS**, preservando o visual **Moderno 1** (fundo `#070A18`, painéis translúcidos `#151827` e destaques índigo `#6366F1` → ciano `#22D3EE`) e as funcionalidades do projeto Flutter original.

## Recursos

- **Layout responsivo de três painéis**: barra lateral (`Sidebar`), lista de notas (`NoteList`) e editor (`EditorPane`), com drawer e modo mobile.
- **Cadernos coloridos, tags, favoritas, Hoje, lixeira e busca**.
- **Editor Markdown** com barra de formatação (`B`, `I`, `S`, `H1`, `H2`, lista, checklist, destaque, código), auto-salvamento e modo **Visualizar** com checklists interativos.
- **Persistência offline** em **IndexedDB** (`memorium.db`), mantendo o mesmo schema JSON do Flutter.
- **Sincronização com Google Drive** (`appDataFolder`) e **anexos grandes** com upload resumível na pasta `Memorium` via Google Drive REST API v3.
- **Bloqueio por PIN de 6 dígitos** com **PBKDF2 (HMAC-SHA256, 100.000 iterações)** via Web Crypto API, limite de tentativas e bloqueio automático ao alternar abas.

## Configuração (opcional)

Para habilitar o login Google e a sincronização/anexos no Drive:

1. Siga [docs/CONFIGURAR_GOOGLE.md](docs/CONFIGURAR_GOOGLE.md) para criar um Client ID OAuth 2.0 Web.
2. Copie `.env.example` para `.env` e preencha `VITE_GOOGLE_WEB_CLIENT_ID`.

## Rodar localmente

```bash
npm install
npm run dev
```

O servidor inicia em `http://0.0.0.0:3000`.
