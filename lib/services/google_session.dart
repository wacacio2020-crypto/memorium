import 'package:http/http.dart' as http;

abstract class GoogleSession {
  Future<http.Client?> restore();
  Future<http.Client> signIn();
  Future<void> signOut();
}
