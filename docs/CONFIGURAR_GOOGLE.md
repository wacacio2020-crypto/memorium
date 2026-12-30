# Configurar o Google (login, sincronização e Drive)

## 1. Projeto e API

1. Acesse o Google Cloud Console e crie o projeto **Memorium**.
2. Em **APIs e serviços → Biblioteca**, ative a **Google Drive API**.
3. Em **Tela de consentimento OAuth**, escolha *Externo*, preencha nome e e-mail e adicione os escopos:
   - `.../auth/drive.appdata` (guarda as notas em pasta oculta do app)
   - `.../auth/drive.file` (anexos criados pelo próprio app)
4. Adicione seu e-mail como **usuário de teste** (enquanto o app não for publicado).

## 2. Credenciais OAuth (três clientes)

| Plataforma | Tipo de cliente | Dados necessários |
|---|---|---|
| Web | Aplicativo da Web | Origem JavaScript: `https://SEU-USUARIO.github.io` |
| Android | Android | Pacote `app.memorium.memorium` + SHA-1 da sua keystore |
| Windows | App para computador | Gera ID e *secret* |

## 3. Keystore do Android (assinatura fixa)

Sem uma keystore fixa, o SHA-1 muda a cada build e o login Google para de funcionar no APK.

```bash
keytool -genkey -v -keystore upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias memorium
keytool -list -v -keystore upload.jks -alias memorium
base64 -w0 upload.jks > upload.jks.b64
```

Use o SHA-1 mostrado no cliente Android do passo 2.

## 4. Secrets do GitHub

Em **Settings → Secrets and variables → Actions**:

- `GOOGLE_WEB_CLIENT_ID`
- `GOOGLE_DESKTOP_CLIENT_ID`
- `GOOGLE_DESKTOP_CLIENT_SECRET`
- `ANDROID_KEYSTORE_BASE64` (conteúdo de `upload.jks.b64`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Observações

- Na web, o token do Google dura cerca de 1 hora; depois disso o app mostra **Reconectar**.
- Biometria não existe na versão web; ali vale o PIN.
- Enquanto o app estiver em modo de teste no Google, o login expira a cada 7 dias.
