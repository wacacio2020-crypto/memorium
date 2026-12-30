#define AppName "Memorium"
#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

[Setup]
AppId={{B6F1D6E2-5C0B-4C7E-9E9A-3F2A5E7D1A10}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Memorium
DefaultDirName={autopf}\Memorium
DefaultGroupName=Memorium
OutputDir=..\dist
OutputBaseFilename=Memorium-Setup
SetupIconFile=..\windows\runner\resources\app_icon.ico
UninstallDisplayIcon={app}\memorium.exe
Compression=lzma2/ultra64
InternalCompressLevel=ultra
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=admin
DisableDirPage=no
DisableProgramGroupPage=yes

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; GroupDescription: "Atalhos:"

[Files]
Source: "..\build\windows\x64\runner\Release\*"; DestDir: "{app}"; Excludes: "*.pdb,*.exp,*.lib,*.ilk"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\Memorium"; Filename: "{app}\memorium.exe"
Name: "{autodesktop}\Memorium"; Filename: "{app}\memorium.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\memorium.exe"; Description: "Abrir o Memorium"; Flags: nowait postinstall skipifsilent
