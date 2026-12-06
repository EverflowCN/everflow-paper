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
