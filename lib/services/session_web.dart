import 'package:googleapis_auth/auth_browser.dart';
import 'package:googleapis_auth/googleapis_auth.dart';
import 'package:http/http.dart' as http;

import '../core/config.dart';
import 'google_session.dart';

GoogleSession createSession() => _WebSession();

class _WebSession implements GoogleSession {
  BrowserOAuth2Flow? _flow;

  @override
  Future<http.Client?> restore() async => null;

  @override
  Future<http.Client> signIn() async {
    if (Config.webClientId.isEmpty) {
      throw StateError('GOOGLE_WEB_CLIENT_ID nao configurado.');
    }
    _flow ??= await createImplicitBrowserFlow(
      ClientId(Config.webClientId),
      Config.scopes,
    );
    final AuthClient client = await _flow!.clientViaUserConsent();
    return client;
  }

  @override
  Future<void> signOut() async {
    _flow?.close();
    _flow = null;
  }
}
