import re,subprocess,unittest,tempfile,shutil
from unittest.mock import patch
from pathlib import Path
from render import escape,rich,choice_rich,render,merge_layers,resolve,external_css_reference,normalize_soft_breaks,prepared_stem,render_structured_text,render_structured_text

class AnswerExport(unittest.TestCase):
 @unittest.skipUnless(shutil.which('xelatex') and shutil.which('pdftotext'), 'XeLaTeX environment unavailable')
 def test_compiled_answer_appendix(self):
  questions=[{'_source':'relax','_id':'ds-1-2','stem':'一加一等于（ ）。','options':{'A':'一','B':'二','C':'三','D':'四'},'answer':'B','explanation':'因为 $1+1=2$。'}]
  with tempfile.TemporaryDirectory() as tmp:
   for flag in (False,True):
    pdf=render({'title':'答案分册验证','layout':'compact','includeAnswers':flag},questions,Path(tmp)/str(flag))
    output=subprocess.check_output(['pdftotext','-layout',str(pdf),'-'],text=True)
    self.assertIn('一加一等于',output)
    self.assertEqual('答案与解析' in output,flag)
    if flag:self.assertIn('因为',output)
 def test_optional_answer_pages_follow_paper_order(self):
  questions=[{'_source':'relax','_id':'ds-1-2','stem':'第一题','answer':'B','explanation':'第一题解析'},
             {'_source':'zhenti','_id':'2024-1','stem':'第二题','answer':'A','analysis':'第二题解析'}]
  with tempfile.TemporaryDirectory() as tmp, patch('render.subprocess.run') as compile_tex:
   compile_tex.return_value.returncode=0
   dest=Path(tmp)
   render({'title':'测试','layout':'compact'},questions,dest)
   self.assertFalse((dest/'answers.tex').exists())
   render({'title':'测试','layout':'compact','includeAnswers':True},questions,dest)
   answers=(dest/'answers.tex').read_text()
   self.assertLess(answers.index('第 1 题'),answers.index('第 2 题'))
   self.assertIn('答案：}B',answers)
   self.assertIn('第一题解析',answers)
   self.assertIn('第二题解析',answers)

class Safety(unittest.TestCase):
 def test_bounded_asset_retry(self):
  from render import fetch
  from urllib.error import HTTPError
  from io import BytesIO
  with patch('render.urllib.request.build_opener') as factory,patch('render.time.sleep') as sleep:
   opener=factory.return_value
   opener.open.side_effect=[HTTPError('https://evera.top/data/test',503,'temporary',{},None),BytesIO(b'ok')]
   self.assertEqual(fetch('https://evera.top/data/test'),b'ok')
   self.assertEqual(opener.open.call_count,2)
   sleep.assert_called_once_with(1)
   opener.open.reset_mock();opener.open.side_effect=HTTPError('https://evera.top/data/test',403,'denied',{},None)
   with self.assertRaises(HTTPError):fetch('https://evera.top/data/test')
   self.assertEqual(opener.open.call_count,1)
   with self.assertRaises(ValueError):fetch('https://example.com/test')
   self.assertEqual(opener.open.call_count,1)
 def test_tex_injection(self):
  for s in [r'\input{/etc/passwd}',r'$\input{secret}$',r'$^^5cinput{secret}$']:
   self.assertNotIn(r'\input{',rich(s))
 def test_math(self):self.assertEqual(r'$\frac{1}{2}$',rich(r'$\frac{1}{2}$'))
 def test_ascii_blank_vs_function_call(self):
  text=rich('调用 wait()/signal()，边是()，正确的有( )个。')
  self.assertIn('wait()/signal()',text)
  self.assertEqual(text.count(r'\blank{}'),2)
  self.assertNotIn(r'wait\blank{}',text)
 def test_subitem_markers_start_paragraphs(self):
  roman=rich('关于栈：I 第一项；II 第二项；III 第三项；IV 第四项。')
  self.assertEqual(roman.count(r'\par '),4)
  self.assertIn('：'+r'\par '+'I 第一项；'+r'\par '+'II 第二项；'+r'\par '+'III 第三项；'+r'\par '+'IV 第四项。',roman)
  circled=rich('步骤包括：①第一步；②第二步；③第三步；④第四步。')
  self.assertEqual(circled.count(r'\par '),4)
  self.assertIn('：'+r'\par '+'①第一步；'+r'\par '+'②第二步；'+r'\par '+'③第三步；'+r'\par '+'④第四步。',circled)
 def test_subitem_markers_do_not_break_protocol_or_option_summary(self):
  text=rich('I/O 指令；答案仅 I、II、III；PCIe。')
  self.assertNotIn(r'\par I/O',text)
  self.assertNotIn('、'+r'\par ',text)
 def test_choice_renderer_never_emits_paragraph_tokens(self):
  option=choice_rich('I、II、III；II、III、IV；①第一项；②第二项')
  self.assertNotIn(r'\par',option)
  self.assertIn('I、II、III',option)
 def test_choice_regression_from_failed_export(self):
  questions=[{'_source':'relax','_id':'regression','stem':'测试题。','options':{
   'A':'I、II、III','B':'II、III、IV','C':'I、III、IV','D':'I、II、IV'}}]
  dest=Path('/tmp/pdf-verification/choice-regression')
  pdf=render({'title':'选择题段落回归','layout':'compact'},questions,dest)
  self.assertGreater(pdf.stat().st_size,10000)
  tex=(dest/'questions.tex').read_text(encoding='utf8')
  self.assertNotIn(r'\fourchoices{\par',tex)
 def test_escape(self):self.assertEqual(r'a\_b\%',escape('a_b%'))
 def test_svg_css_allows_local_fragments_only(self):
  self.assertFalse(external_css_reference('marker-end:url(#arrow)'))
  self.assertFalse(external_css_reference('fill: url("#gradient-1")'))
  self.assertTrue(external_css_reference('fill:url(https://example.com/a.svg#x)'))
  self.assertTrue(external_css_reference('fill:url(data:image/svg+xml;base64,AAAA)'))
  self.assertTrue(external_css_reference('@import url("https://example.com/x.css")'))
 def test_imported_soft_linebreaks_do_not_split_tokens(self):
  text=normalize_soft_breaks('一个系统中仅有\nP₁\n和\nP₂\n两个作业。\n\nP₁\n：计算 60ms')
  self.assertIn('仅有 P₁ 和 P₂ 两个作业。',text)
  self.assertIn('P₁：计算 60ms',text)
  self.assertNotIn('P₁\n和\nP₂',text)
 def test_imported_lists_keep_line_structure(self):
  text=normalize_soft_breaks('(1) 第一问\n(2) 第二问\n(3) 第三问')
  self.assertEqual(text,'(1) 第一问\n(2) 第二问\n(3) 第三问')
 def test_imported_duplicate_table_is_removed_when_figure_exists(self):
  q={'stem':'假设 5 个进程\nP₀\n、\nP₁\n共享资源。\n\n进程 | 已分配资源 | 最大需求\nP 0 | 3 | 5\nP 1 | 4 | 6',
     'options':{'A':'x','B':'y','C':'z','D':'w'},
     'figures':[{'src':'/data/zhenti/assets/2012/q27-resource-table.svg'}]}
  text=prepared_stem(q)
  self.assertNotIn('|',text)
  self.assertIn('P₀、P₁ 共享资源。',text)
 def test_imported_pipe_table_renders_as_latex_table(self):
  text=render_structured_text('某系统如下表。\n\n进程 | 计算时间 | I/O 时间\nP₁ | 90% | 10%\nP₂ | 50% | 50%\nP₃ | 15% | 85%\n\n请选择。')
  self.assertIn(r'\begin{tabularx}',text)
  self.assertIn(r'P₁ & 90\% & 10\%',text)
  self.assertNotIn('进程 | 计算时间 | I/O 时间',text)
 def test_real_zhenti_override_cleanup(self):
  payload={'title':'真题导入格式回归','layout':'compact','questions':[{'source':'zhenti','id':'2012-27'},{'source':'zhenti','id':'2012-29'}]}
  overrides=[
   {'bank':'zhenti','entity_id':'2012-27','patch':{'stem':'假设 5 个进程\nP₀\n、\nP₁\n、\nP₂\n、\nP₃\n、\nP₄\n共享三类资源\nR₁\n、\nR₂\n、\nR₃\n，这些资源总数分别为 18、6、22。\n\n进程 | 已分配资源 | 资源最大需求\nR 1 | R 2 | R 3 | R 1 | R 2 | R 3\nP 0 | 3 | 2 | 3 | 5 | 5 | 10'}},
   {'bank':'zhenti','entity_id':'2012-29','patch':{'stem':'一个多道批处理系统中仅有\nP₁\n和\nP₂\n两个作业，\nP₂\n比\nP₁\n晚 5ms 到达。\n\nP₁\n：计算 60ms，I/O 80ms，计算 20ms'}}
  ]
  questions=resolve(payload,overrides)
  first=prepared_stem(questions[0]);second=prepared_stem(questions[1])
  self.assertNotIn('|',first)
  self.assertIn('P₀、P₁、P₂、P₃、P₄ 共享三类资源 R₁、R₂、R₃',first)
  self.assertIn('P₁ 和 P₂',second)
  self.assertIn('P₁：计算 60ms',second)
  self.assertNotIn('P₁\n和\nP₂',second)
 def test_pipe_table_renders_as_latex_table(self):
  text=normalize_soft_breaks('进程 | 计算时间 | I/O 时间\nP₁ | 90% | 10%\nP₂ | 50% | 50%\nP₃ | 15% | 85%')
  rendered=render_structured_text(text)
  self.assertIn(r'\begin{tabularx}',rendered)
  self.assertIn(r'90\%',rendered)
  self.assertNotIn('P₁ | 90',rendered)
 def test_reported_pdf_layout_regression(self):
  payload={'title':'截图问题回归','layout':'compact','questions':[
   {'source':'zhenti','id':'2013-31'},
   {'source':'zhenti','id':'2010-4'},
   {'source':'zhenti','id':'2012-29'},
   {'source':'zhenti','id':'2012-27'}
  ]}
  overrides=[
   {'bank':'zhenti','entity_id':'2013-31','patch':{'stem':'某系统正在执行三个进程\nP₁\n、\nP₂\n和\nP₃\n，各进程的计算 (CPU) 时间和 I/O 时间比例如下表所示。\n\n进程 | 计算时间 | I/O 时间\nP₁ | 90% | 10%\nP₂ | 50% | 50%\nP₃ | 15% | 85%\n\n为提高系统资源利用率，合理的进程优先级设置应为（ ）。'}},
   {'bank':'zhenti','entity_id':'2012-29','patch':{'stem':'一个多道批处理系统中仅有\nP₁\n和\nP₂\n两个作业，\nP₂\n比\nP₁\n晚 5ms 到达，它们的计算和 I/O 操作顺序如下：\n\nP₁\n：计算 60ms，I/O 80ms，计算 20ms\n\nP₂\n：计算 120ms，I/O 40ms，计算 40ms'}},
   {'bank':'zhenti','entity_id':'2012-27','patch':{'stem':'假设 5 个进程\nP₀\n、\nP₁\n、\nP₂\n、\nP₃\n、\nP₄\n共享三类资源\nR₁\n、\nR₂\n、\nR₃\n，这些资源总数分别为 18、6、22。\n\n进程 | 已分配资源 | 资源最大需求\nR 1 | R 2 | R 3 | R 1 | R 2 | R 3\nP 0 | 3 | 2 | 3 | 5 | 5 | 10'}}
  ]
  questions=resolve(payload,overrides)
  dest=Path('/tmp/pdf-verification/reported-layout')
  pdf=render(payload,questions,dest)
  self.assertGreater(pdf.stat().st_size,10000)
  tex=(dest/'questions.tex').read_text(encoding='utf8')
  self.assertEqual(tex.count(r'\begin{tabularx}'),1)
  self.assertNotIn('P₁\\par 和\\par P₂',tex)
  self.assertNotIn('进程 | 已分配资源',tex)
  self.assertIn('P₁ 和 P₂',tex)
  from PIL import Image
  images=sorted(dest.glob('figure-*.png'))
  self.assertGreaterEqual(len(images),2)
  for image in images:
   with Image.open(image) as im:
    px=im.convert('RGB').getpixel((0,0))
    self.assertGreaterEqual(min(px),245)
 def test_original_supplement_wins(self):
  paraphrase={'stem':'summary','verification':{'status':'verified','mode':'cross-checked-paraphrase'}}
  original={'stem':'original','verification':{'status':'verified','mode':'original-paper'}}
  merged=merge_layers([{'questions':{'1':paraphrase}},{'questions':{'1':original,'2':original}}])
  self.assertEqual(merged['questions']['1'],original)
  self.assertIn('2',merged['questions'])
 def test_real_relax_ascii_blanks(self):
  payload={'title':'Relax 半角空格回归','layout':'compact','questions':[
   {'source':'relax','id':'ds-5-37'},
   {'source':'relax','id':'ds-5-44'},
   {'source':'relax','id':'os-2-26'},
   {'source':'relax','id':'os-1-17'},
   {'source':'relax','id':'os-2-9'},
  ]}
  questions=resolve(payload,[])
  rendered=[rich(q.get('stem','')) for q in questions]
  self.assertIn(r'\blank{}',rendered[0])
  self.assertIn(r'\blank{}',rendered[1])
  self.assertIn(r'\blank{}',rendered[2])
  self.assertIn('sin()',rendered[3])
  self.assertIn('wait()',rendered[4])
 def test_canonical_figures(self):
  payload={'title':'408 真题图片排版验证','layout':'compact','questions':[{'source':'zhenti','id':'2010-4'},{'source':'zhenti','id':'2012-27'},{'source':'zhenti','id':'2012-29'},{'source':'zhenti','id':'2019-38'}]}
  questions=resolve(payload,[])
  self.assertTrue(any(q.get('figures') for q in questions))
  dest=Path('/tmp/pdf-verification/canonical')
  render(payload,questions,dest)
  tex=(dest/'questions.tex').read_text(encoding='utf8')
  self.assertNotIn('P₁\\par',tex)
  self.assertNotIn('P₂\\par',tex)
  self.assertNotIn('进程 | 已分配资源',tex)
  from PIL import Image
  with Image.open(dest/'figure-1.png') as im:
   px=im.convert('RGB').getpixel((0,0))
   self.assertGreaterEqual(min(px),245)
 def test_failed_zhenti_export_regression(self):
  ids=['2015-17','2024-37','2023-15','2010-27','2023-3','2012-11','2010-18','2019-38','2026-29','2009-36','2010-28','2022-26','2017-34','2018-23','2012-10','2026-33','2011-19','2026-10','2024-3','2026-18','2019-22','2019-4','2022-6','2016-21','2011-15','2024-9','2009-17','2025-9','2010-38','2016-11','2012-27','2011-36','2024-30','2018-5','2022-13','2026-14','2022-30','2015-32','2026-37','2019-23']
  payload={'title':'408 仿真组卷 · 408 真题','layout':'compact','questions':[{'source':'zhenti','id':qid} for qid in ids]}
  questions=resolve(payload,[])
  self.assertEqual(len(questions),40)
  self.assertTrue(all((q.get('stem') or q.get('figures')) for q in questions))
  pdf=render(payload,questions,Path('/tmp/pdf-verification/failed-zhenti-regression'))
  self.assertGreater(pdf.stat().st_size,10000)
 def test_reported_76397_export_regression(self):
  ids=['2009-33','2016-27','2009-18','2016-16','2024-6','2009-34','2016-9','2014-21','2010-36','2013-31','2016-40','2025-4','2010-4','2018-28','2015-20','2023-36','2019-4','2020-12','2012-29','2022-32','2012-27','2023-27','2023-8','2022-1','2013-21','2024-7','2012-36','2023-21','2019-19','2020-25','2017-13','2022-8','2016-7','2021-33','2012-33','2021-16','2023-19','2021-4','2018-23','2011-24']
  overrides=[
   {'bank':'zhenti','entity_id':'2013-31','patch':{'stem':'某系统正在执行三个进程\nP₁\n、\nP₂\n和\nP₃\n，各进程的计算 (CPU) 时间和 I/O 时间比例如下表所示。\n\n进程 | 计算时间 | I/O 时间\nP₁ | 90% | 10%\nP₂ | 50% | 50%\nP₃ | 15% | 85%\n\n为提高系统资源利用率，合理的进程优先级设置应为（ ）。'}},
   {'bank':'zhenti','entity_id':'2012-29','patch':{'stem':'一个多道批处理系统中仅有\nP₁\n和\nP₂\n两个作业，\nP₂\n比\nP₁\n晚 5ms 到达，它们的计算和 I/O 操作顺序如下：\n\nP₁\n：计算 60ms，I/O 80ms，计算 20ms\n\nP₂\n：计算 120ms，I/O 40ms，计算 40ms\n\n若不考虑调度和切换时间，则完成两个作业需要的时间最少是（ ）。'}},
   {'bank':'zhenti','entity_id':'2012-27','patch':{'stem':'假设 5 个进程\nP₀\n、\nP₁\n、\nP₂\n、\nP₃\n、\nP₄\n共享三类资源\nR₁\n、\nR₂\n、\nR₃\n，这些资源总数分别为 18、6、22。T0 时刻的资源分配情况如下表所示，此时存在的一个安全序列是（ ）。\n\n进程 | 已分配资源 | 资源最大需求\nR 1 | R 2 | R 3 | R 1 | R 2 | R 3\nP 0 | 3 | 2 | 3 | 5 | 5 | 10\nP 1 | 4 | 0 | 3 | 5 | 3 | 6\nP 2 | 4 | 0 | 5 | 4 | 0 | 11\nP 3 | 2 | 0 | 4 | 4 | 2 | 5\nP 4 | 3 | 1 | 4 | 4 | 2 | 4'}}
  ]
  payload={'title':'408 仿真组卷 · 408 真题','layout':'compact','questions':[{'source':'zhenti','id':qid} for qid in ids]}
  questions=resolve(payload,overrides)
  self.assertEqual(len(questions),40)
  dest=Path('/tmp/pdf-verification/reported-76397')
  pdf=render(payload,questions,dest)
  self.assertGreater(pdf.stat().st_size,10000)
  tex=(dest/'questions.tex').read_text(encoding='utf8')
  self.assertNotIn('P₁\\par 和\\par P₂',tex)
  self.assertNotIn('进程 | 已分配资源',tex)
  self.assertIn(r'\begin{tabularx}',tex)
  figure_files=sorted(dest.glob('figure-*.png'))
  self.assertTrue(figure_files)
  from PIL import Image
  self.assertTrue(any(min(Image.open(path).convert('RGB').getpixel((0,0)))>=245 for path in figure_files))
 def test_compile(self):
  questions=[{'_source':'zhenti','_id':str(i),'stem':r'验证题。调用 wait()/signal()，答案位置（ ）数据，另一处（ ），已知 $A=\begin{bmatrix}1&2\\3&4\end{bmatrix}$，请判断 $2^{10}$ 的值。','options':{'A':'1024','B':'2048','C':'4096','D':'8192'}} for i in range(1,21)]
  for layout in ['compact','spacious']:
   dest=Path('/tmp/pdf-verification')/layout
   pdf=render({'title':'408 组卷排版验证','layout':layout},questions,dest)
   self.assertGreater(pdf.stat().st_size,10000)
   text=subprocess.run(['pdftotext','-layout',str(pdf),'-'],capture_output=True,text=True,check=True).stdout
   for number in (1,2,3,20):
    self.assertRegex(text,rf'(?m)^\s*{number}\.\s')
   paper_tex=(dest/'paper.tex').read_text(encoding='utf8')
   self.assertIn(r'\begin{qitems}',paper_tex)
   self.assertIn(r'\end{qitems}',paper_tex)
   self.assertIn(r'\input{00-user-config/05-watermark-config.tex}',paper_tex)
   self.assertIn(r'\input{90-core/everflow-watermark-core.sty}',paper_tex)
   self.assertTrue((dest/'assets/watermark/water.png').is_file())
   self.assertIn(r'\providecommand{\EverflowExamWatermarkEnabled}{true}',(dest/'00-user-config/05-watermark-config.tex').read_text(encoding='utf8'))
   tex=(dest/'questions.tex').read_text(encoding='utf8')
   self.assertIn(r'调用 wait()/signal()，答案位置\blank{}数据，另一处\blank{}，',tex)
   self.assertNotIn(r'wait\blank{}',tex)
   self.assertNotIn(r'\\blank',tex)
   self.assertNotIn(r'\blank数据',tex)
   self.assertNotIn('blankNone',tex)
   self.assertNotIn('blankNone',text)
   if layout=='spacious':
    self.assertIn(r'\vspace*{25mm}',tex)
   else:
    self.assertNotIn(r'\vspace*{25mm}',tex)

if __name__=='__main__':unittest.main()
