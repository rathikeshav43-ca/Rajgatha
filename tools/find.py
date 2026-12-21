#!/usr/bin/env python3
"""Search src/ and print a window of context around each hit (works on very long lines).
Usage: python3 tools/find.py REGEX [chars_before] [chars_after] [max_hits]"""
import re,sys,glob,os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src')
pat=re.compile(sys.argv[1]); b=int(sys.argv[2]) if len(sys.argv)>2 else 80; a=int(sys.argv[3]) if len(sys.argv)>3 else 160; mx=int(sys.argv[4]) if len(sys.argv)>4 else 30
n=0
for f in sorted(glob.glob(root+'/**/*.*',recursive=True)):
    if not f.endswith(('.js','.css','.html')): continue
    for i,l in enumerate(open(f,encoding='utf-8').read().split('\n'),1):
        for m in pat.finditer(l):
            print(f"{os.path.relpath(f,root)}:{i}: …{l[max(0,m.start()-b):m.end()+a]}…"); n+=1
            if n>=mx: sys.exit()
