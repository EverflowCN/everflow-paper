import tempfile,unittest
from pathlib import Path
from unittest.mock import patch,Mock
from email import policy
from email.parser import BytesParser
from export_delivery import encode_pair,deliver_export,PAIR_SCHEMA,PAIR_MAX_BYTES

class PairDelivery(unittest.TestCase):
 def test_multipart_exact_pdf_bytes(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp)
   pair={'questions':root/'q.pdf','answers':root/'a.pdf'}
   for name,path in pair.items():path.write_bytes(b'%PDF-1.7\n'+name.encode())
   data,mime=encode_pair(pair)
   parsed=BytesParser(policy=policy.default).parsebytes(('Content-Type: '+mime+'\r\nMIME-Version: 1.0\r\n\r\n').encode()+data)
   parts=list(parsed.iter_parts())
   self.assertEqual(len(parts),2)
   for part in parts:
    name=part.get_param('name',header='content-disposition')
    self.assertEqual(part.get_content_type(),'application/pdf')
    self.assertEqual(part.get_payload(decode=True),pair[name].read_bytes())
   pair['answers'].write_bytes(b'not a PDF')
   with self.assertRaises(ValueError):encode_pair(pair)
 def test_delivery_paths(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp)
   pdf=root/'old.pdf';pdf.write_bytes(b'%PDF-1.7\nlegacy')
   call=Mock(return_value={'ok':True})
   legacy={'payload':{'schema':'everflow-pdf-export-v1'}}
   with patch('render.render',return_value=pdf):
    deliver_export(legacy,[],root,call)
   self.assertEqual(call.call_args_list[-1].args,('upload',))
   self.assertEqual(call.call_args_list[-1].kwargs['pdf'],pdf.read_bytes())
   call.reset_mock()
   job={'payload':{'schema':PAIR_SCHEMA,'exportMode':'separate','bookOptions':{'cover':True}}}
   pair={'questions':root/'q.pdf','answers':root/'a.pdf'}
   with patch('export_center.render_pair',return_value=pair) as renderer:
    deliver_export(job,[],root,call)
    self.assertEqual(renderer.call_args.args[-1],{'cover':True})
   self.assertEqual(call.call_args_list[-1].args,('upload_pair',))
   self.assertEqual(call.call_args_list[-1].kwargs['pair'],pair)
   call.return_value={'ok':False}
   with patch('export_center.render_pair',return_value=pair):
    with self.assertRaises(RuntimeError):deliver_export(job,[],root,call)
if __name__=='__main__':unittest.main()
