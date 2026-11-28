"""Run after `npx cap add android`: landscape lock, camera permission, app icon. Safe to re-run."""
import re, os
from PIL import Image

root = os.path.join(os.path.dirname(__file__), '..')
man = os.path.join(root, 'android/app/src/main/AndroidManifest.xml')
t = open(man, encoding='utf-8').read()
if 'screenOrientation' not in t:
    t = t.replace('<activity', '<activity\n            android:screenOrientation="sensorLandscape"', 1)
if 'android.permission.CAMERA' not in t:
    t = t.replace('<uses-permission android:name="android.permission.INTERNET" />',
                  '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />')
open(man, 'w', encoding='utf-8').write(t)

res = os.path.join(root, 'android/app/src/main/res')
src = Image.open(os.path.join(root, 'public/icon-512.png')).convert('RGBA')
for d, leg, fg in [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]:
    p = os.path.join(res, f'mipmap-{d}')
    ic = src.resize((leg, leg), Image.LANCZOS)
    ic.save(os.path.join(p, 'ic_launcher.png')); ic.save(os.path.join(p, 'ic_launcher_round.png'))
    canvas = Image.new('RGBA', (fg, fg), (0, 0, 0, 0)); s = int(fg * 0.62)
    canvas.paste(src.resize((s, s), Image.LANCZOS), ((fg - s) // 2, (fg - s) // 2)); canvas.save(os.path.join(p, 'ic_launcher_foreground.png'))
bg = os.path.join(res, 'values/ic_launcher_background.xml')
open(bg, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#14141A</color>\n</resources>\n')
print('android project patched')
