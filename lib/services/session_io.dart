import 'dart:convert';
import 'dart:io';

import 'package:extension_google_sign_in_as_googleapis_auth/extension_google_sign_in_as_googleapis_auth.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:googleapis_auth/auth_io.dart';
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';

import '../core/config.dart';
import 'google_session.dart';

GoogleSession createSession() =>
    Platform.isAndroid ? _AndroidSession() : _DesktopSession();

class _AndroidSession implements GoogleSession {
  final _google = GoogleSignIn(scopes: Config.scopes);

  @override
  Future<http.Client?> restore() async {
    final account = await _google.signInSilently();
    if (account == null) return null;
    return _google.authenticatedClient();
  }

  @override
  Future<http.Client> signIn() async {
    final account = await _google.signIn();
    if (account == null) throw StateError('Login cancelado.');
    final client = await _google.authenticatedClient();
    if (client == null) throw StateError('Sem permissao para o Google Drive.');
    return client;
  }

  @override
  Future<void> signOut() => _google.signOut();
}

class _DesktopSession implements GoogleSession {
  static const _key = 'memorium_google_credentials';
  final _store = const FlutterSecureStorage();

  ClientId get _id =>
      ClientId(Config.desktopClientId, Config.desktopClientSecret);

  Future<void> _save(AccessCredentials c) => _store.write(
        key: _key,
        value: jsonEncode({
          'type': c.accessToken.type,
          'data': c.accessToken.data,
          'expiry': c.accessToken.expiry.toUtc().toIso8601String(),
          'refresh': c.refreshToken,
        }),
      );

  http.Client _wrap(AutoRefreshingAuthClient client) {
    client.credentialUpdates.listen(_save);
    return client;
  }

  @override
  Future<http.Client?> restore() async {
    if (Config.desktopClientId.isEmpty) return null;
    final raw = await _store.read(key: _key);
    if (raw == null) return null;
    final m = jsonDecode(raw) as Map<String, dynamic>;
    final refresh = m['refresh'] as String?;
    if (refresh == null) return null;
    final creds = AccessCredentials(
      AccessToken(
        m['type'] as String,
        m['data'] as String,
        DateTime.parse(m['expiry'] as String).toUtc(),
      ),
      refresh,
      Config.scopes,
    );
    return _wrap(autoRefreshingClient(_id, creds, http.Client()));
  }

  @override
  Future<http.Client> signIn() async {
    if (Config.desktopClientId.isEmpty) {
      throw StateError('GOOGLE_DESKTOP_CLIENT_ID nao configurado.');
    }
    final client = await clientViaUserConsent(_id, Config.scopes, (url) {
      launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
    });
    await _save(client.credentials);
    return _wrap(client);
  }

  @override
  Future<void> signOut() => _store.delete(key: _key);
}
