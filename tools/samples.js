/* Makes the pictures in samples/ again from report.html. Run it after every change of the sample reports:
   node tools/samples.js   (needs Playwright with Chromium, pdftoppm and Pillow) */
const {chromium}=require('playwright'),{execFileSync:run}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const root=path.join(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'samples-'));
const KEY=['student','institution','consolidated','individual'],font=fs.readFileSync(path.join(root,'fonts/mukta-400.woff2')).toString('base64');
const CSS=`@page{size:A4;margin:12mm 0 16mm}@page:first{margin-top:0}
html,html body,html body :is(main,#rep){background:#fff!important}html body :is(.top1,.menu,.skip,.foot,.burger,.head a:not(.brand)){display:none!important}.head{position:static!important}.head>.w{min-height:118px!important;padding-inline:max(20px,4vw)!important}.brand svg{width:70px!important}.brand b{font-size:42px!important}.brand small{font-size:15px!important}
.head .kind{text-align:right!important;font-size:15px;line-height:1.35;color:#53605c;margin:0 0 0 auto}.head .kind b{font-size:17px;color:#1b2522}
html body *{border-bottom-left-radius:0}html body main :is(h1,.meta){border-radius:0!important}html body .head{border-bottom:4px solid #123f36!important}
html body section:has(.list){break-inside:auto!important}tr,.gh,.wk,.wy{break-inside:avoid}h2,h3,.gh,.wy{break-after:avoid}html body .wb{grid-template-columns:minmax(0,1fr)!important}html body main>div{padding-bottom:0}html body section{margin-top:40px!important}`;
(async()=>{const b=await chromium.launch(),count={};
  await Promise.all(KEY.map(async(k,i)=>{const p=await b.newPage();await p.goto('file://'+path.join(root,'report.html'));await p.click('#b'+i);const name=(await p.textContent('#b'+i)).trim();
    await p.click('.seg [data-v=web]');await p.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<i class="get" hidden></i>')); /* the page may be printed here, like a student's own report */
    await p.addStyleTag({content:CSS});
    await p.evaluate(async n=>{document.querySelector('.head>.w').insertAdjacentHTML('beforeend','<p class="kind"><b></b><br>Sample. All names and figures are invented.</p>');document.querySelector('.kind b').textContent=n;await document.fonts.ready},name);
    const line=s=>`<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font})}</style><div style="width:100%;padding:0 10mm;display:flex;justify-content:space-between;font:10px P;color:#53605c">${s}</div>`;
    await p.pdf({path:`${tmp}/${k}.pdf`,format:'A4',preferCSSPageSize:true,scale:.88,printBackground:true,displayHeaderFooter:true,headerTemplate:'<i></i>',footerTemplate:line(`<span>Verolect, ${name}. Sample, with invented names and figures</span><span>Page <i class="pageNumber" style="font-style:normal"></i> of <i class="totalPages" style="font-style:normal"></i></span>`)});
    run('pdftoppm',['-r','130','-png',`${tmp}/${k}.pdf`,`${tmp}/${k}`]);await p.close()}));await b.close();
  run('python3',['-c',`import glob,re,sys
from PIL import Image
for f in glob.glob(sys.argv[1]+'/*.png'):
    k,n=re.search(r'([a-z]+)-0*(\\d+)\\.png$',f).groups();Image.open(f).convert('RGB').resize((1076,1522)).save(f'{sys.argv[2]}/{k}-{n}.webp',quality=82,method=6)`,tmp,path.join(root,'samples')]);
  for(const k of KEY)console.log(k,fs.readdirSync(tmp).filter(f=>f.startsWith(k)&&f.endsWith('.png')).length,'pages');fs.rmSync(tmp,{recursive:true})})();
