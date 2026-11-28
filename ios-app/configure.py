from pathlib import Path
import plistlib, re
root=Path(__file__).resolve().parent
app=root/'ios/App/App'
delegate=app/'AppDelegate.swift'
if not delegate.exists(): raise SystemExit('Unexpected Capacitor template: AppDelegate.swift not found')
text=delegate.read_text().split('// KOTOBA NATIVE BEGIN')[0].rstrip()
native=(root/'native/KotobaNative.swift').read_text()
delegate.write_text(text+'\n\n// KOTOBA NATIVE BEGIN\n'+native+'\n')
story=app/'Base.lproj/Main.storyboard'
s=story.read_text()
s,n=re.subn(r'customClass="(?:CAPBridgeViewController|KotobaViewController)"(?: customModule="[^"]*")?(?: customModuleProvider="[^"]*")?', 'customClass="KotobaViewController" customModule="App" customModuleProvider="target"',s)
if n!=1: raise SystemExit('Unexpected storyboard template: native controller not configured')
story.write_text(s)
info=app/'Info.plist'
with info.open('rb') as f: p=plistlib.load(f)
p.update({'CFBundleDisplayName':'ことばえほん ぽかぽか','NSMicrophoneUsageDescription':'保護者がことばカードに声を録音するために使用します。録音は端末内に保存されます。','NSPhotoLibraryUsageDescription':'保護者がことばカードに写真を選択するために使用します。写真は端末内に保存されます。','NSCameraUsageDescription':'保護者がことばカード用の写真を撮影する場合に使用します。','CFBundleDevelopmentRegion':'ja'})
with info.open('wb') as f: plistlib.dump(p,f)
