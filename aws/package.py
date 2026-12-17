from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import subprocess,hashlib,io
root=Path(__file__).resolve().parents[1]
out=root/'out'
def packed(files):
 buf=io.BytesIO()
 with ZipFile(buf,'w',ZIP_DEFLATED) as z:
  for name,data in files.items():z.writestr(name,data)
 return buf.getvalue()
files={f:(out/'aws'/f).read_bytes() for f in ['index.cjs','app.js','style.css','index.html']}
artifacts={'portal.zip':packed(files),'template.yaml':(root/'aws/template.yaml').read_bytes()}
artifacts['SHA256SUMS']=''.join(hashlib.sha256(v).hexdigest()+'  '+k+'\n' for k,v in artifacts.items())
artifacts['__main__.py']=(root/'aws/deploy.py').read_bytes()
artifacts['START-HERE.md']=(root/'aws/README.md').read_bytes()
if (root/'.git').exists():
 paths=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().strip('\0').split('\0')
 # Include new project modules even before their first commit.
 sources=['app/*.ts','app/*.tsx','app/*.css','aws/*.ts','aws/*.tsx','aws/*.mjs',
          'scripts/offline-runtime.mjs','scripts/styles.mjs','tests/*.test.mjs','PROJECT-STRUCTURE.md']
 paths+=subprocess.check_output(['git','ls-files','--others','--exclude-standard','-z','--',*sources],cwd=root).decode().strip('\0').split('\0')
else:
 paths=[str(f.relative_to(root)).replace(chr(92),'/') for f in root.rglob('*') if f.is_file() and not set(f.relative_to(root).parts)&{'.git','node_modules','out','dist','.next','.vinext','.wrangler','.sites-runtime'}]
for name in paths:
 f=root/name
 if name and f.is_file() and not f.name.startswith(('.env','.dev.vars')) and f.suffix not in ['.pem','.key','.tsbuildinfo']:
  artifacts['LearnLens/'+name]=f.read_bytes()
path=out/'LearnLens-AWS.zip'
path.write_bytes(packed(artifacts))
with ZipFile(path) as z:
 assert not z.testzip()
 for required in ['aws/service.mjs','aws/services/cognito.mjs','app/Workspace.tsx',
                  'app/api/portal/classwork.ts','app/styles/base.css','PROJECT-STRUCTURE.md']:
  assert 'LearnLens/'+required in z.namelist(), required
with ZipFile(out/'LearnLens-Source.zip','w',ZIP_DEFLATED) as source:
 for name,data in artifacts.items():
  if name.startswith('LearnLens/'):source.writestr(name,data)
print(path, path.stat().st_size)

