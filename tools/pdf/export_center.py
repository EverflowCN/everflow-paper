"""Trusted canonical question data -> matched question/answer PDF pair.

This module deliberately does not change the legacy single-PDF queue API.
Both editions consume the same resolved question snapshot in the same order.
"""
from pathlib import Path
from render import render

DEFAULT_EXPORT_OPTIONS={
    'cover':True,'contents':True,'duplex':True,
    'keepQuestion':True,'evenPages':True,'source':True,'quickKey':True,
}

def render_pair(payload,questions,dest,options=None):
    if not questions:raise ValueError('No questions to export')
    if options is not None and (not isinstance(options,dict) or any(k not in DEFAULT_EXPORT_OPTIONS or type(v) is not bool for k,v in options.items())):
        raise ValueError('Invalid export options')
    settings={**DEFAULT_EXPORT_OPTIONS,**(options or {})}
    target=Path(dest)
    base={'title':str(payload.get('title') or 'Everflow 组卷')[:100],'layout':payload.get('layout','spacious')}
    if base['layout'] not in ('compact','spacious'):raise ValueError('Invalid layout')
    # Separate compilation directories prevent aux files and answers leaking into the student book.
    question_pdf=render(base,questions,target/'questions',edition='questions',book_options=settings)
    answer_pdf=render(base,questions,target/'answers',edition='answers',book_options=settings)
    return {'questions':question_pdf,'answers':answer_pdf}

def package_pair(pair,dest):
    """Bundle two already compiled PDFs; archive names are fixed, not user paths."""
    from zipfile import ZipFile, ZIP_DEFLATED
    target=Path(dest)
    if set(pair)!= {'questions','answers'}:raise ValueError('Expected both book editions')
    paths={k:Path(v) for k,v in pair.items()}
    for path in paths.values():
        with path.open('rb') as stream:
            if stream.read(5)!=b'%PDF-':raise ValueError('Invalid PDF edition')
        if path.stat().st_size>20*1024*1024:raise ValueError('PDF edition exceeds size limit')
    if target.resolve() in {p.resolve() for p in paths.values()}:raise ValueError('Archive must not overwrite PDF')
    target.parent.mkdir(parents=True,exist_ok=True)
    from tempfile import NamedTemporaryFile
    with NamedTemporaryFile(dir=target.parent,suffix='.zip',delete=False) as tmp:
        temporary=Path(tmp.name)
    try:
        with ZipFile(temporary,'w',compression=ZIP_DEFLATED) as archive:
            archive.write(paths['questions'],'试题册.pdf')
            archive.write(paths['answers'],'答案册.pdf')
        temporary.replace(target)
    finally:
        temporary.unlink(missing_ok=True)
    return target
