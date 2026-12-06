"""Versioned worker delivery adapter. No change to legacy PDF jobs.
Pair jobs are enabled only after the server and every claiming worker are upgraded.
"""
from pathlib import Path
from uuid import uuid4

PAIR_SCHEMA='everflow-pdf-export-v2'
PAIR_MAX_BYTES=20*1024*1024

def encode_pair(pair):
    if set(pair)!= {'questions','answers'}:raise ValueError('Expected two editions')
    files={}
    for name,path in pair.items():
        path=Path(path)
        if path.stat().st_size>PAIR_MAX_BYTES:raise ValueError('Edition too large')
        files[name]=path.read_bytes()
        if not files[name].startswith(b'%PDF-'):raise ValueError('Invalid PDF edition')
    if sum(map(len,files.values()))>PAIR_MAX_BYTES:raise ValueError('Combined PDF size exceeds 20 MiB')
    boundary='everflow-'+uuid4().hex
    parts=[]
    for name,data in files.items():
        parts.extend([('--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"; filename="'+name+'.pdf"\r\nContent-Type: application/pdf\r\n\r\n').encode('ascii'),data,b'\r\n'])
    parts.append(('--'+boundary+'--\r\n').encode('ascii'))
    return b''.join(parts),'multipart/form-data; boundary='+boundary

def deliver_export(job,questions,dest,call):
    from render import render
    from export_center import render_pair
    payload=job['payload']
    if payload.get('schema')==PAIR_SCHEMA:
        if payload.get('exportMode')!='separate':raise ValueError('Unsupported pair export mode')
        pair=render_pair(payload,questions,dest,payload.get('bookOptions'))
        call('update',{'status':'storing'},job)
        result=call('upload_pair',job=job,pair=pair)
    else:
        pdf=render(payload,questions,dest)
        call('update',{'status':'storing'},job)
        result=call('upload',job=job,pdf=pdf.read_bytes())
    if not isinstance(result,dict) or result.get('ok') is not True:
        raise RuntimeError('Export upload was not committed by server')
    return result
