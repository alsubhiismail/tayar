#!/usr/bin/env python3
# يولّد نسخة الإنجليزي من ملفات تيار العربية: كل سطر في ملف الترجمة = نص من الكود ⇒ بديله
# إذا تغير نص عربي أو انضاف جديد يوقف ويقول وش الناقص، فما يطلع عربي في الإنجليزي بالغلط
# الاستخدام: python3 i18n/make_en.py [المجلد]
import re,sys,os
H=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1] if len(sys.argv)>1 else os.path.dirname(H)
AR=re.compile('[\u0600-\u06FF]')
# أسطر العربي فيها مفتاح للمقارنة أو تنظيف للنص المكتوب، مب كلام يشوفه المستخدم
KEEP=['"ظفار"','"البحر المتوسط"','"بحر مرمرة"','"البحر الأحمر"','t = s.replace(/[٠-٩]','t = t.replace(/شمال','const normAr','loc.name === "موقعي الحالي"','name: "موقعي الحالي"','name: n ? "قرب " + n.near','العربية</button>','S.loc.name === "موقعي الحالي"']
def strip(s):
  s=re.sub(r'(?m)(^|[\s;{}(),])//(?![^\n]*["\'`]\s*[;,)])[^\n]*',r'\1',s);return re.sub(r'/\*.*?\*/','',s,flags=re.S)
def make(src,tr,out):
  s=open(f'{D}/{src}',encoding='utf8').read();P=[]
  for l in open(f'{H}/{tr}',encoding='utf8'):
    l=l.rstrip('\n')
    if ' ⇒ ' in l: P.append(tuple(l.split(' ⇒ ',1)))
  bad=[]
  # علامات مؤقتة: عشان ترجمة ما تتبدل مرة ثانية بترجمة أقصر
  M=[]
  for a,b in sorted(P,key=lambda p:-len(p[0])):
    opt=a.startswith('?')
    if opt:a=a[1:]
    if a not in s:
      if not opt: bad.append('مو موجود: '+a[:110])
      continue
    M.append(b);s=s.replace(a,f'\x01{len(M)-1}\x02')
  s=re.sub('\x01(\\d+)\x02',lambda m:M[int(m[1])],s)
  for i,l in enumerate(strip(s).split('\n'),1):
    if AR.search(l) and not any(k in l for k in KEEP): bad.append(f'{out}:{i} '+' | '.join(x.strip() for x in re.findall(r'.{0,30}[\u0600-\u06FF][\u0600-\u06FF ،؟.]*.{0,15}',l))[:260])
  open(f'{D}/{out}','w',encoding='utf8').write('// ملف مولّد من '+src+' عن طريق i18n/make_en.py، لا تعدله بيدك\n'+s)
  return bad
bad=make('app.js','app_en.txt','app.en.js')+make('seasons.js','seasons_en.txt','seasons.en.js')
# كل اسم مكان لازم له ترجمة
sp=open(f'{D}/spots.js',encoding='utf8').read();nm=open(f'{D}/names.en.js',encoding='utf8').read()
for n in sorted(set(re.findall(r'name: "([^"]+)"',sp)+re.findall(r'\["([^"]+)", -?\d',sp))):
  if f'"{n}": "' not in nm: bad.append('اسم بدون ترجمة: '+n)
print('\n'.join(bad) or 'تمام');sys.exit(bool(bad))
