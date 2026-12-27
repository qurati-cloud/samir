import json,sys,os,subprocess
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
def lit(v,k=''):
    if k=='p_keys':return 'array['+','.join(map(lit,v))+']::text[]'
    if v is None:return 'null'
    if isinstance(v,bool):return str(v).lower()
    if isinstance(v,(int,float)):return repr(v)
    if isinstance(v,(dict,list)):v=json.dumps(v)
    return "'"+v.replace("'","''")+"'"
class H(SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_POST(s):
        f=s.path.split('/')[-1];a=json.loads(s.rfile.read(int(s.headers['Content-Length'])));assert f.replace('_','').isalnum()
        q='set role anon; select %s(%s)'%(f,','.join('%s=>%s'%(x,lit(v,x)) for x,v in a.items()))
        r=subprocess.run(['psql','-h','/tmp/smpg','-p','5598','-U','postgres','-d','sm','-qAt','-v','ON_ERROR_STOP=1'],input=q,capture_output=True,text=True);k=200
        if r.returncode:k=400;b=json.dumps({'message':r.stderr.split('ERROR:')[1].split('\n')[0].strip()});print(f,b,flush=True)
        else:
            t=r.stdout.strip()
            try:b=json.dumps(json.loads(t)) if t else 'null'
            except ValueError:b=json.dumps(t)
        b=b.encode();s.send_response(k);s.send_header('Content-Type','application/json');s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
os.chdir(sys.argv[1]);ThreadingHTTPServer(('127.0.0.1',8124),H).serve_forever()
