import json,glob,sys,os
src=os.path.dirname(os.path.abspath(__file__))
d={'en':{},'id':{},'ms':{}}
for f in sorted(glob.glob(src+'/*.tsv')):
    for l in open(f,encoding='utf8'):
        l=l.rstrip('\n')
        if not l: continue
        p=[x.replace('\\n','\n') for x in l.split('\t')]
        for i,lg in enumerate(['en','id','ms']): d[lg][p[0]]=p[i+1]
out=sys.argv[1]
open(out,'w',encoding='utf8').write('/* 自動產生：i18n_src/*.tsv → 翻譯字典（en / id / ms） */\nwindow.I18N_DATA = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(d['en']),'keys')
