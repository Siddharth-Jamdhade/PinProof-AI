$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$sdk="$env:USERPROFILE\AppData\Local\Android\Sdk"
$bt="$sdk\build-tools\35.0.0"
$jar="$sdk\platforms\android-35\android.jar"
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
$env:Path="$env:JAVA_HOME\bin;$env:Path"
New-Item -ItemType Directory -Path assets,classes,dex -Force | Out-Null
if (!(Test-Path "$env:USERPROFILE\.android\debug.keystore")) {
  New-Item -ItemType Directory -Force "$env:USERPROFILE\.android" | Out-Null
  & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -validity 10000
}
Copy-Item index.html assets\index.html -Force
& "$env:JAVA_HOME\bin\javac.exe" --release 8 -cp "$jar" -d classes MainActivity.java
if($LASTEXITCODE){throw "Compilation failed"}
$files=Get-ChildItem .\classes -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& "$bt\d8.bat" --lib "$jar" --min-api 26 --output dex $files
if($LASTEXITCODE){throw "Dex failed"}
& "$bt\aapt.exe" package -f -M AndroidManifest.xml -I "$jar" -A assets -F unsigned.apk
if($LASTEXITCODE){throw "Resource build failed"}
Copy-Item .\dex\classes.dex .\classes.dex -Force
& "$bt\aapt.exe" add unsigned.apk classes.dex
if($LASTEXITCODE){throw "Packaging failed"}
& "$bt\zipalign.exe" -f 4 unsigned.apk aligned.apk
& "$bt\apksigner.bat" sign --ks "$env:USERPROFILE\.android\debug.keystore" --ks-pass pass:android --ks-key-alias androiddebugkey --out PinProof.apk aligned.apk
if($LASTEXITCODE){throw "Signing failed"}
& "$bt\apksigner.bat" verify --verbose PinProof.apk
& "$bt\aapt.exe" dump badging PinProof.apk | Select-Object -First 9
