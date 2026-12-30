import os
import pathlib

gradle_kts = pathlib.Path("android/app/build.gradle.kts")
gradle_groovy = pathlib.Path("android/app/build.gradle")
has_keystore = pathlib.Path("android/app/upload.jks").exists()

if gradle_kts.exists():
    s = gradle_kts.read_text()
    s = s.replace("flutter.minSdkVersion", "23")
    if has_keystore and "signingConfigs {" not in s:
        block = '''    signingConfigs {
        create("release") {
            storeFile = file("upload.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }

'''
        s = s.replace("    buildTypes {", block + "    buildTypes {", 1)
        s = s.replace('signingConfigs.getByName("debug")', 'signingConfigs.getByName("release")')
    if "lintVital" not in s:
        # O lint do AGP 9.3 quebra por dentro no assembleRelease
        # (stacktrace interno, LINT_PRINT_STACKTRACE) e derruba o APK,
        # mesmo sem apontar erro no app. checkReleaseBuilds=false sozinho
        # nao impede a tarefa lintVital de rodar e quebrar; por isso ela
        # e desligada aqui. O flutter analyze continua valendo no Dart.
        s += '''
android {
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

tasks.configureEach {
    if (name.startsWith("lintVital")) {
        enabled = false
    }
}

// APK mais leve: sem a biblioteca x86_64 (so serve para emulador);
// celulares reais usam arm64-v8a / armeabi-v7a.
android {
    defaultConfig {
        ndk {
            abiFilters += listOf("arm64-v8a", "armeabi-v7a")
        }
    }
}
'''
    gradle_kts.write_text(s)
elif gradle_groovy.exists():
    s = gradle_groovy.read_text()
    s = s.replace("flutter.minSdkVersion", "23")
    gradle_groovy.write_text(s)
