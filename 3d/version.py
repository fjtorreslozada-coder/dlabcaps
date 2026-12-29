# Run before every publish: python3 3d/version.py 20261229a (from the root of the repo)
# gives every 3D file a version in its address, so a browser never mixes an old copy with a new page
import re,glob,sys
V=sys.argv[1];s=open('order.html').read()
m=re.search(r'<script type="importmap">(\{.*?\})</script>',s);import json
j=json.loads(m[1]);im={k:v for k,v in j['imports'].items() if not k.startswith('./')}
for f in sorted(glob.glob('3d/**/*.js',recursive=True)):
    if f not in('3d/armador.js','3d/boot.js'): im['./'+f]='./'+f+'?v='+V
s=s.replace(m[0],'<script type="importmap">'+json.dumps({'imports':im},separators=(',',':'))+'</script>')
s,n=re.subn(r'src="3d/boot\.js(\?v=\w+)?"','src="3d/boot.js?v='+V+'"',s);assert n==1
s,n=re.subn(r'DLAB_BUILD:2026\w+',"DLAB_BUILD:"+V,s);s,n2=re.subn(r"var B='2026\w+'","var B='"+V+"'",s);print(n,n2)
open('order.html','w').write(s)
