import re,shutil,subprocess,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from export_center import render_pair,DEFAULT_EXPORT_OPTIONS

QUESTIONS=[
 {'_source':'zhenti','_id':'2024-1','stem':'验证题干甲：一加一等于（ ）。','options':{'A':'一','B':'二','C':'三','D':'四'},'answer':'B','analysis':'专用解析甲：因为 $1+1=2$。'},
 {'_source':'zhenti','_id':'2025-2','stem':'验证题干乙：选择正确答案（ ）。','options':{'A':'正确','B':'错误','C':'错误','D':'错误'},'answer':'A','analysis':'专用解析乙。'},
]

class ExportPair(unittest.TestCase):
 def test_options_and_order(self):
  with tempfile.TemporaryDirectory() as tmp,patch('render.subprocess.run') as compiler:
   compiler.return_value.returncode=0
   target=Path(tmp)
   pair=render_pair({'title':'分册验证'},QUESTIONS,target)
   q=target/'questions';a=target/'answers'
   self.assertEqual(set(pair),{'questions','answers'})
   self.assertTrue((q/'questions.tex').exists())
   self.assertFalse((q/'answers.tex').exists())
   self.assertEqual((a/'questions.tex').read_text(),'')
   student=(q/'questions.tex').read_text()
   teacher=(a/'answers.tex').read_text()
   self.assertNotIn('专用解析',student)
   self.assertIn('2024 年真题',student)
   self.assertIn(r'\vspace*{25mm}',student)
   self.assertIn('选择题快对',teacher)
   self.assertIn('B & A',teacher)
   self.assertLess(teacher.index('专用解析甲'),teacher.index('专用解析乙'))
   self.assertIn('详细解析',teacher)
   self.assertIn(r'\ExportEvenPagestrue',(q/'book-settings.tex').read_text())
   self.assertEqual(compiler.call_count,4)
 def test_reject_invalid_options(self):
  with self.assertRaises(ValueError):render_pair({},QUESTIONS,'unused',{'cover':'true'})
  with self.assertRaises(ValueError):render_pair({},QUESTIONS,'unused',{'unknown':True})
 def test_disable_options(self):
  with tempfile.TemporaryDirectory() as tmp,patch('render.subprocess.run') as compiler:
   compiler.return_value.returncode=0
   root=Path(tmp)
   render_pair({'layout':'compact'},QUESTIONS,root,{k:False for k in DEFAULT_EXPORT_OPTIONS})
   self.assertNotIn('选择题快对',(root/'answers'/'answers.tex').read_text())
   self.assertNotIn('2024 年真题',(root/'questions'/'questions.tex').read_text())
   self.assertNotIn(r'\vspace*{25mm}',(root/'questions'/'questions.tex').read_text())
 @unittest.skipUnless(all(shutil.which(x) for x in ('xelatex','pdftotext','pdfinfo')), 'XeLaTeX/poppler required')
 def test_compile_pdf_pair(self):
  root=Path('/tmp/pdf-verification/export-pair')
  pair=render_pair({'title':'分册验证'},QUESTIONS,root)
  for name,path in pair.items():
   self.assertTrue(path.is_file())
   info=subprocess.check_output(['pdfinfo',str(path)],text=True)
   pages=int(re.search(r'(?m)^Pages:\s+(\d+)',info).group(1))
   self.assertEqual(pages%2,0)
   text=subprocess.check_output(['pdftotext','-layout',str(path),'-'],text=True)
   self.assertIn('目录',text)
   if name=='questions':
    self.assertIn('验证题干甲',text)
    self.assertIn('验证题干乙',text)
    self.assertNotIn('专用解析',text)
   else:
    self.assertIn('选择题快对',text)
    self.assertIn('专用解析甲',text)
    self.assertIn('专用解析乙',text)
    self.assertNotIn('验证题干甲',text)
   subprocess.run(['pdftoppm','-f','1','-l','1','-scale-to','1000','-png',str(path),str(root/name/'cover')],check=True)

if __name__=='__main__':unittest.main()
