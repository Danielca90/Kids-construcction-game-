# Reemplaza los íconos y pantallas de inicio de las plantillas de Capacitor por los de Fichitas, al mismo tamaño.
#   python3 assets/apply.py     (después de: node assets/render.mjs)
import glob, os
from PIL import Image, ImageDraw
A = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(A)
icon = Image.open(f'{A}/icon-only.png').convert('RGBA')
fg = Image.open(f'{A}/icon-foreground.png').convert('RGBA')
BG = (205, 238, 253, 255)

def fit(img, w, h):
    return img.resize((w, h), Image.LANCZOS)
def splash(w, h):
    s = Image.new('RGBA', (w, h), BG); k = int(min(w, h) * 0.42); s.alpha_composite(fit(fg, k, k), ((w - k) // 2, (h - k) // 2)); return s
def rounded(img):
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).ellipse((0, 0, img.size[0] - 1, img.size[1] - 1), fill=255)
    out = img.copy(); out.putalpha(m); return out

n = 0
for p in glob.glob(f'{R}/ios/App/App/Assets.xcassets/AppIcon.appiconset/*.png'):
    w, h = Image.open(p).size; fit(icon, w, h).convert('RGB').save(p); n += 1           # Apple no acepta transparencia en el ícono
for p in glob.glob(f'{R}/ios/App/App/Assets.xcassets/Splash.imageset/*.png'):
    w, h = Image.open(p).size; splash(w, h).convert('RGB').save(p); n += 1
for p in glob.glob(f'{R}/android/app/src/main/res/mipmap-*/*.png'):
    w, h = Image.open(p).size; name = os.path.basename(p)
    img = fit(fg, w, h) if 'foreground' in name else rounded(fit(icon, w, h)) if 'round' in name else fit(icon, w, h)
    img.save(p); n += 1
for p in glob.glob(f'{R}/android/app/src/main/res/drawable*/splash.png'):
    w, h = Image.open(p).size; splash(w, h).convert('RGB').save(p); n += 1
# fondo del ícono adaptable de Android: celeste
for p in glob.glob(f'{R}/android/app/src/main/res/values/ic_launcher_background.xml'):
    open(p, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#CDEEFD</color>\n</resources>\n')
print('imágenes reemplazadas:', n)
