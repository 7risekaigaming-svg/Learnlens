"""Run as python3 LearnLens-AWS.zip in AWS CloudShell, or unpack and run __main__.py."""
import os, sys, re, subprocess, hashlib, zipfile, tempfile, time
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError

def aws(*args, optional=False):
    cmd=['aws',*args,'--output','text','--no-cli-pager']
    p=subprocess.run(cmd,capture_output=True,text=True)
    if p.returncode and not optional:
        raise SystemExit(p.stderr.strip() or p.stdout.strip() or 'AWS command failed.')
    return None if p.returncode else p.stdout.strip()

def inspect_bundle(path):
    with zipfile.ZipFile(path) as z:
        for filename in ['portal.zip','template.yaml','SHA256SUMS']:
            Path(filename).write_bytes(z.read(filename))
    for line in Path('SHA256SUMS').read_text().splitlines():
        digest,name=line.split()
        if name not in ('portal.zip','template.yaml') or hashlib.sha256(Path(name).read_bytes()).hexdigest()!=digest:
            raise SystemExit('Package verification failed.')
    with zipfile.ZipFile('portal.zip') as z:
        if set(z.namelist())!={'index.html','app.js','style.css','index.cjs'} or z.testzip():
            raise SystemExit('Invalid Lambda bundle.')

def check(url):
    for attempt in range(5):
        try:
            with urlopen(url+'/',timeout=25) as response:
                if b'LearnLens' not in response.read(): raise ValueError('Unexpected homepage')
            try:
                urlopen(url+'/api/portal',timeout=25)
            except HTTPError as error:
                if error.code==401: return
            raise ValueError('Expected anonymous HTTP 401')
        except Exception as e:
            if attempt==4: raise SystemExit('Stack created but HTTPS check failed: '+str(e))
            time.sleep(4)

def deploy():
    region=os.environ.get('AWS_REGION') or os.environ.get('AWS_DEFAULT_REGION') or 'us-east-1'
    os.environ.update(AWS_DEFAULT_REGION=region,AWS_REGION=region,AWS_PAGER='')
    stack=os.environ.get('STACK','learnlens-ms6')
    model=os.environ.get('BEDROCK_MODEL','')
    if not re.fullmatch('[A-Za-z][A-Za-z0-9-]{0,44}',stack): raise SystemExit('Invalid stack name')
    account=aws('sts','get-caller-identity','--query','Account')
    bucket='learnlens-build-'+account+'-'+region+'-'+hashlib.sha256(stack.encode()).hexdigest()[:10]
    key='releases/'+hashlib.sha256(Path('portal.zip').read_bytes()).hexdigest()+'.zip'
    if '--update-only' in sys.argv:
        aws('cloudformation','describe-stacks','--stack-name',stack,'--query','Stacks[0].StackId')
        if 'BEDROCK_MODEL' not in os.environ:
            model=aws('lambda','get-function-configuration','--function-name',stack+'-portal','--query','Environment.Variables.MODEL')
            if model=='None': model=''
    aws('cloudformation','validate-template','--template-body','file://template.yaml')
    print('Account',account,'| Region',region,'| Stack',stack,'| Bedrock',model or 'disabled')
    print('This creates or updates an internet-accessible login, Lambda, an IAM role, Cognito, DynamoDB, CloudWatch logs and S3. AWS charges may apply.')
    print('Build bucket',bucket)
    owner=input('Administrator email you control: ').strip().lower()
    if not re.fullmatch(r'[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}',owner): raise SystemExit('Invalid email.')
    if aws('cloudformation','describe-stacks','--stack-name',stack,'--query','Stacks[0].StackId',optional=True):
        current=aws('lambda','get-function-configuration','--function-name',stack+'-portal','--query','Environment.Variables.OWNER')
        if current!=owner: raise SystemExit('Use the original administrator email when updating this stack.')
    if input('Type DEPLOY to continue: ').strip()!='DEPLOY': raise SystemExit('Cancelled before changes.')
    if aws('s3api','head-bucket','--bucket',bucket,'--expected-bucket-owner',account,optional=True) is None:
        aws('s3','mb','s3://'+bucket,'--region',region)
    aws('s3api','put-public-access-block','--bucket',bucket,'--expected-bucket-owner',account,'--public-access-block-configuration','BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true')
    aws('s3api','put-object','--expected-bucket-owner',account,'--bucket',bucket,'--key',key,'--body','portal.zip','--server-side-encryption','AES256')
    print('Waiting for CloudFormation. Deployment can take several minutes.',flush=True)
    # The deploy subcommand has a custom CLI parser. Use its default output.
    p=subprocess.run(['aws','cloudformation','deploy','--stack-name',stack,'--template-file','template.yaml','--region',region,'--capabilities','CAPABILITY_IAM','--no-fail-on-empty-changeset','--parameter-overrides','OwnerEmail='+owner,'ArtifactBucket='+bucket,'ArtifactKey='+key,'BedrockModel='+model])
    if p.returncode: raise SystemExit('Check CloudFormation stack events for '+stack)
    url=aws('cloudformation','describe-stacks','--stack-name',stack,'--query',"Stacks[0].Outputs[?OutputKey=='PortalURL'].OutputValue | [0]")
    print('Portal URL:',url,flush=True)
    check(url)
    print('Homepage and anonymous-access checks passed. Choose Administrator and Activate designated owner on first use.')

if __name__=='__main__':
    archive=Path(sys.argv[0]).resolve()
    if not zipfile.is_zipfile(archive): archive=archive.parent/'LearnLens-AWS.zip'
    old=Path.cwd()
    with tempfile.TemporaryDirectory() as folder:
        try:
            os.chdir(folder)
            inspect_bundle(archive)
            if '--check' in sys.argv: print('Package integrity verified. No AWS requests made.')
            else: deploy()
        finally: os.chdir(old)

