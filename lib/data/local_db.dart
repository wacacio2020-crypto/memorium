import 'package:flutter/foundation.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:sembast/sembast.dart';
import 'package:sembast/sembast_io.dart';
import 'package:sembast_web/sembast_web.dart';

class LocalDb {
  static Future<Database> open() async {
    if (kIsWeb) {
      return databaseFactoryWeb.openDatabase('memorium.db');
    }
    final dir = await getApplicationSupportDirectory();
    return databaseFactoryIo.openDatabase(p.join(dir.path, 'memorium.db'));
  }
}
