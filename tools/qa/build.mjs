import fs from'node:fs';import path from'node:path';import{spawnSync,execFileSync}from'node:child_process';import{fileURLToPath}from'node:url';import{root,externalOutput,sourceIdentity}from'./common.mjs';
const destination=externalOutput(process.argv[2]||process.env.QA_SITE||'');if(!process.argv[2]&&!process.env.QA_SITE)throw Error('Specify an external new QA_SITE');if(fs.existsSync(destination))throw Error('Build destination already exists');
const snapshot=destination+'-source';fs.mkdirSync(snapshot,{recursive:false});for(const name of Object.keys(sourceIdentity().manifest)){const p=path.join(snapshot,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(path.join(root,name),p);}
const qa=path.dirname(fileURLToPath(import.meta.url));let command='bash',args=[path.join(qa,'jekyll-build.sh'),snapshot,destination,qa];
if(process.platform==='win32'&&process.env.QA_NATIVE_RUBY==='1'){
 command='ruby';args=['-rbundler/setup','-rgithub-pages','-e','load Gem.bin_path("jekyll", "jekyll")','--','build','--safe','--config',path.join(snapshot,'_config.yml')+','+path.join(qa,'pages-context.yml'),'--source',snapshot,'--destination',destination];
 Object.assign(process.env,{BUNDLE_GEMFILE:path.join(qa,'Gemfile'),JEKYLL_ENV:'production',PAGES_ENV:'dotcom',PAGES_REPO_NWO:'Robinlee0929/chinese-chess-training'});
}else if(process.platform==='win32'){const unix=p=>execFileSync('wsl',['--exec','wslpath','-a',p],{encoding:'utf8'}).trim();command='wsl';args=['--exec','env',...(process.env.QA_GEM_HOME?['QA_GEM_HOME='+process.env.QA_GEM_HOME]:[]),'bash',...args.map(unix)];}
const r=spawnSync(command,args,{stdio:'inherit',env:process.env,windowsHide:true});if(r.error)console.error(r.error.message);process.exit(r.status??2);
