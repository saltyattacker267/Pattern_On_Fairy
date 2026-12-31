"""안드로이드 설치 파일(APK) 만들기. 먼저 저장소 루트에서 app_build.py를 실행한다.

사용법: py -V:3.13 app/mobile/build_apk.py
필요한 것: JDK 21과 Android SDK (기본 위치 %LOCALAPPDATA%/Android/jdk-21, Sdk), app/mobile에서 npm install
서명 키: 사용자 폴더의 .pattern_on_fairy (없으면 새로 만든다). 이 키를 잃으면 기존 앱을 지워야 새 버전을 설치할 수 있으므로 따로 보관한다.
"""
import json
import os
import secrets
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ANDROID = os.path.join(os.environ['LOCALAPPDATA'], 'Android')
KEY_DIR = os.path.join(os.path.expanduser('~'), '.pattern_on_fairy')
KEY_PROPS = os.path.join(KEY_DIR, 'keystore.properties')

env = dict(os.environ, POF_KEY_PROPERTIES=KEY_PROPS, CAPACITOR_TELEMETRY_DISABLED='1')
env['JAVA_HOME'] = os.environ.get('JAVA_HOME') or os.path.join(ANDROID, 'jdk-21')
env['ANDROID_HOME'] = os.environ.get('ANDROID_HOME') or os.path.join(ANDROID, 'Sdk')


def make_key():
    os.makedirs(KEY_DIR, exist_ok=True)
    store = os.path.join(KEY_DIR, 'release.jks').replace('\\', '/')
    if os.path.exists(store):
        sys.exit('[FAIL] release.jks는 있는데 keystore.properties가 없습니다. 보관한 사본을 되돌려 주세요')
    password = secrets.token_hex(16)
    subprocess.run([os.path.join(env['JAVA_HOME'], 'bin', 'keytool'), '-genkeypair', '-keystore', store, '-alias', 'pof',
                    '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Pattern on Fairy',
                    '-storepass:env', 'POF_PW', '-keypass:env', 'POF_PW'], check=True, env=dict(env, POF_PW=password))
    with open(KEY_PROPS, 'w', encoding='ascii') as f:
        f.write(f'storeFile={store}\npassword={password}\nalias=pof\n')


if not os.path.exists(os.path.join(ROOT, 'dist', 'www', 'index.html')):
    sys.exit('[FAIL] 먼저 py -V:3.13 app_build.py를 실행하세요')
if not os.path.exists(KEY_PROPS):
    make_key()
subprocess.run('npx cap sync android', shell=True, check=True, cwd=HERE, env=env)
subprocess.run([os.path.join(HERE, 'android', 'gradlew.bat'), '--no-daemon', 'assembleRelease'], check=True, cwd=os.path.join(HERE, 'android'), env=env)
with open(os.path.join(HERE, 'package.json'), encoding='utf-8') as f:
    version = json.load(f)['version']
out = os.path.join(ROOT, 'dist', 'mobile', f'PatternOnFairy_Android_{version}.apk')
os.makedirs(os.path.dirname(out), exist_ok=True)
shutil.copyfile(os.path.join(HERE, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'), out)
print(f'[SUCCESS] {os.path.getsize(out) / 1e6:.0f}MB: {out}')
