import fs from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import subsetFont from 'subset-font'
import * as icons from 'simple-icons'
const read=p=>JSON.parse(fs.readFileSync(p))
const c=read('profile/config.json'), dir='profile/cards/'
fs.mkdirSync(dir,{recursive:true})
const data=fs.existsSync('profile/data/github.json')?read('profile/data/github.json'):null
const font=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff')
const portrait=await sharp(c.portrait).extract(c.crop).resize(c.portraitGrid,c.portraitGrid).sharpen().greyscale().raw().toBuffer()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const rect=(x,y,w,h,color,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
const anim=(markup,i=0,type='build')=>`<g class="motion" style="animation-name:${type};animation-delay:${(i-2).toFixed(2)}s">${markup}</g>`
const titles={}
const picture=(id,width,url)=>{
 const attrs=`width="${width}%" alt="${esc(titles[id])}"`
 if(url)return `<a href="${esc(url)}"><img ${attrs} src="profile/cards/${id}.svg"></a>`
 return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img ${attrs} src="profile/cards/${id}-light.svg"></picture>`
}
const glyphs={N:['10001','11001','11001','10101','10011','10011','10001'],A:['01110','10001','10001','11111','10001','10001','10001'],M:['10001','11011','10101','10101','10001','10001','10001']}
const slugs={'C++':'cplusplus','Next.js':'nextdotjs','Node.js':'nodedotjs',Email:'gmail','Express.js':'express','CSS3':'css','Tailwind CSS':'tailwindcss','ONNX Runtime':'onnx','GitHub Actions':'githubactions'}
const catalog=new Map(Object.values(icons).filter(i=>i.slug).map(i=>[i.slug,i]))
const inside=(x,y)=>c.silhouette.reduce((v,p,i,a)=>{const q=a[(i+1)%a.length];return (p[1]>y)!==(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0]?!v:v},false)
for(const [theme,p] of Object.entries(c.themes)){
 const [bg,border,ink,muted,...sq]=p
 const txt=(x,y,s,size=19,color=ink,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`
 const head=(title,meta,w=1280)=>rect(32,30,9,9,sq[3],1)+txt(56,41,title,21)+txt(w-32,40,meta,15,muted,'end')+rect(32,61,w-64,1,border,0)
 const card=async(id,w,h,title,body)=>{
 titles[id]=title
 const chars=body.replace(/<[^>]*>/g,'')+title
 const embedded=(await subsetFont(font,chars,{targetFormat:'woff2'})).toString('base64')
 fs.writeFileSync(dir+id+'-'+theme+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(title)}</title><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${embedded}) format('woff2')}text{font-family:JB,monospace}.motion{animation-duration:12s;animation-iteration-count:infinite;animation-timing-function:ease-out}@keyframes build{0%,96%,100%{opacity:.13}9%,89%{opacity:1}}@keyframes drop{0%,96%,100%{opacity:.12;transform:translateY(-5px)}9%,89%{opacity:1;transform:none}}@keyframes shine{0%,96%,100%{opacity:.13}10%,89%{opacity:1}15%{opacity:.72}}@keyframes slide{from{stroke-dashoffset:2}to{stroke-dashoffset:-100}}.snake{animation:slide 12s linear infinite}@media(prefers-reduced-motion:reduce){.motion,.snake{animation:none!important}}</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="14" fill="${bg}" stroke="${border}" stroke-width="2"/>${body}</svg>\n`)
 }
 const logo=(name,x,y,size)=>{
 const icon=catalog.get(slugs[name]||name.toLowerCase())
 if(name==='LinkedIn')return rect(x,y,size,size,'#0a66c2',4)+`<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="white" d="M4 9h3v11H4zm1.5-5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM10 9h3v1.6c1.4-2.8 7-2.8 7 2.2V20h-3v-6.1c0-3-3.8-2.8-3.8 0V20H10z"/></svg>`
 const symbols={
 'Tiptap':'M3 5h12v3h-4v12H7V8H3zm12 6h7v3h-2v6h-3v-6h-2z',
 'SQL':'M4 6Q12 0 20 6Q12 12 4 6V18Q12 24 20 18V6M4 12Q12 18 20 12',
 'REST APIs':'m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-3 18',
 'WebSocket':'M2 8h17l-4-4m7 12H5l4 4',
 'RAG':'M3 3h11v13H3zM6 7h5m-5 4h4m6 2a4 4 0 1 0 1 0m3 7 3 3',
 'Generative AI':'m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',
 'Agentic AI':'M2 9h6v6H2zM16 2h6v6h-6zM16 16h6v6h-6zM8 12h4V5h4m-4 7v7h4',
 'Vector search':'M3 20 16 7m-7 0h7v7m1 1 5 5',
 'Embeddings':'M3 17h3V8H3zm7 4h3V3h-3zm7-5h3V9h-3z',
 'PGlite':'M3 6Q10 0 17 6Q10 12 3 6v10q4 5 10 3m4-13v6m1 1-4 5h4l-2 5',
 'Astra DB':'M3 6Q12 0 21 6Q12 12 3 6v12q9 7 18 0V6m-14 8 3 2 6-5',
 'Live Demo':'M13 3h8v8m0-8L10 14m0-9H4v15h15v-6',
 'Docs':'M4 3h10l5 5v13H4zm10 0v6h5M7 13h9m-9 4h7'}
 if(!icon && symbols[name])return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="${symbols[name]}"/></svg>`
 if(!icon)throw Error('Missing icon '+name)
 const fill=['000000','181717','000020','FFFFFF'].includes(icon.hex)?ink:'#'+icon.hex
 return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${fill}" d="${icon.path}"/></svg>`
 }
 let hero=rect(416,32,1,356,border)+txt(452,63,'~/'+c.username.toLowerCase(),21,muted)
 const gridSize=c.portraitGrid, pitch=360/gridSize
 const shades=theme==='dark'?['#40171b','#713039','#9c424b','#c26169','#dd8287','#efa8a8','#f7ccc7']:['#39161a','#61292d','#8c3b42','#af555b','#cf7479','#e89b99','#f3c1ba']
 hero+=loop(gridSize**2,i=>{
  const x=i%gridSize,y=Math.floor(i/gridSize),active=inside((x+.5)/gridSize,(y+.5)/gridSize)
  const value=Math.max(0,Math.min(1,(portrait[i]-20)/205))
  const tone=Math.min(6,Math.floor(7*Math.pow(value,theme==='dark'?.82:.94)))
  return anim(rect(35+x*pitch,31+y*pitch,pitch*.88,pitch*.88,active?shades[tone]:sq[0],pitch*.19),(x+y)/gridSize)
 })
 const letters=[...c.header].map(l=>glyphs[l])
 hero+=loop(29*7,i=>{const x=i%29,y=Math.floor(i/29),lit=letters[Math.floor(x/6)]?.[y][x%6]==='1'
 return rect(454+x*24,93+y*24,20,20,(i*37%13<2)?sq[1]:sq[0],4)+(lit?anim(rect(454+x*24,93+y*24,20,20,sq[3],4),x/19,'shine'):'')})
 hero+=txt(453,300,c.name,31)+c.intro.map((line,i)=>txt(454,331+i*27,line,20,muted)).join('')
 await card('hero',1280,420,c.name+' · '+c.intro.join(' / '),hero)
 await card('about',1280,310,'Personal milestones · git log --graph',head('git log --graph','HEAD → profile / grouped by topic')+anim(rect(42,91,3,180,sq[2]),0)+c.about.map(([msg,date],i)=>{const y=100+i*45;return anim(rect(37,y-10,13,13,sq[3],3)+txt(70,y,createHash('sha256').update(msg).digest('hex').slice(0,7),19,muted)+txt(186,y,msg,19)+txt(1246,y,date,17,muted,'end'),i*.25)}).join(''))
 const toolkit=Object.entries(c.stack).map(([group,names],row)=>{
  const y=77+row*114
  const label=group.split(' ')
  let markup=txt(32,y+46,label[0],21)+txt(32,y+72,label.slice(1).join(' '),18,muted)
  for(const [i,name] of names.entries()){
   const x=236+i*126
   const words=name.split(' ')
   markup+=anim(rect(x,y,106,106,border,7)+rect(x+1,y+1,104,104,sq[0],7)+logo(name,x+37,y+13,32)+words.map((w,j)=>txt(x+53,y+70+j*18,w,15,ink,'middle')).join(''),(i+row)*.12,'drop')
  }
  return markup
 }).join('')
 await card('stack',1280,77+Object.keys(c.stack).length*114,'Engineering toolkit / '+Object.values(c.stack).flat().join(', '),head('engineering toolkit','engineering skills & study')+toolkit)
 if(data){
 const days=data.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
 const end=days.at(-1).date,period=days[0].date+' / '+end
 const stats=[['commits',data.totalCommitContributions],['PRs',data.totalPullRequestContributions],['issues',data.publicIssues],['stars',data.stars],['repos',data.repositories]]
 const max=Math.max(1,...stats.map(a=>a[1]))
 await card('stats',630,378,'GitHub statistics · '+stats.map(a=>a.join(' ')).join(', '),head('github / activity',data.followers+' followers',630)+stats.map(([s,v],i)=>{const x=38+i*115,n=v?Math.max(1,Math.round(10*Math.log1p(v)/Math.log1p(max))):0
 return txt(x+42,223-15*n,v,22,ink,'middle')+loop(n*6,j=>anim(rect(x+j%6*14,229-Math.floor(j/6)*15,12,12,sq[2+Math.floor(j/6)%3],2),j/70,'drop'))+txt(x+42,269,s,18,muted,'middle')}).join('')+txt(30,303,'Commits & PRs: '+period,15,muted)+txt(30,329,'Issues: lifetime public authored / '+data.totalIssueContributions+' in calendar',15,muted)+txt(30,355,'Stars & repos: owned public non-forks as of '+end,15,muted))
 const langs=Object.entries(data.languages).sort((a,b)=>b[1].bytes-a[1].bytes),sum=langs.reduce((v,[,l])=>v+l.bytes,0)
 const groups=langs.slice(0,6).map(([name,l])=>({name,color:l.color,pct:l.bytes*100/sum}))
 if(langs.length>6)groups.push({name:'Other',color:muted,pct:100-groups.reduce((a,l)=>a+l.pct,0)})
 let used=0,acc=0
 await card('languages',630,378,'Languages by bytes in owned public non-fork repositories',head('language mix','1 cell ≈ 1%',630)+groups.map(({name,color,pct},i)=>{acc+=pct;let start=used;used=Math.round(acc)
 return loop(used-start,j=>{const k=start+j;return anim(rect(32+k%10*21,82+Math.floor(k/10)*21,18,18,color,3),k/90)})+rect(285,88+i*30,11,11,color,2)+txt(312,100+i*30,name,17)+txt(592,100+i*30,pct.toFixed(1)+'%',17,muted,'end')}).join('')+txt(32,355,'Language bytes summed across owned public non-forks.',15,muted))
 const runs=[];let run=[]
 for(const d of days){if(d.contributionCount)run.push(d);else if(run.length){runs.push(run);run=[]}}
 if(run.length)runs.push(run)
 const longest=runs.reduce((a,b)=>a.length>=b.length?a:b,[]),last=runs.at(-1)||[]
 const current=last.length&&[end,days.at(-2).date].includes(last.at(-1).date)?last:[]
 const range=r=>r.length?r[0].date+' — '+r.at(-1).date:'—'
 let month='',route='M 38 166'
 const levels=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE']
 const grid=data.contributionCalendar.weeks.map((week,i)=>week.contributionDays.map(d=>{
 const x=36+i*22,y=120+d.weekday*19,m=d.date.slice(0,7)
 let label=''
 if(m!==month){if(d.date.endsWith('-01')&&i<52)label=txt(x,105,new Date(d.date+'T12:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),16,muted);month=m}
 if(d.contributionCount)route+=' H '+(x+8)+' V '+(y+8)
 const k=longest.indexOf(d)
 return label+anim(rect(x,y,17,16,sq[levels.indexOf(d.contributionLevel)],3),k<0?i/70:k*.08,'shine')}).join('')).join('')
 await card('calendar',1280,344,'Annual contributions and streaks · '+period,head('contribution calendar',period)+grid+txt(35,284,data.contributionCalendar.totalContributions+' contributions',24)+txt(390,284,'Current / '+current.length+' days',22)+txt(390,318,range(current),17,muted)+txt(795,284,'Longest / '+longest.length+' days',22)+txt(795,318,range(longest),17,muted)+txt(36,321,'Less',15,muted)+loop(5,i=>rect(87+i*20,307,16,16,sq[i]))+txt(195,321,'More',15,muted))
 await card('snake',1280,192,'Contribution snake following active days',`<g transform="translate(0,-76)">${grid}<path class="snake" d="${route}" pathLength="100" stroke-dasharray="2 102" fill="none" stroke="${sq[4]}" stroke-width="7" stroke-linecap="round"/></g>`)
 }else for(const id of ['stats','languages','calendar','snake']){if(!fs.existsSync(dir+id+'-'+theme+'.svg'))throw Error('Fetch GitHub data before the initial render');titles[id]=id+' · last verified GitHub snapshot'}
 await card('featured',1280,76,'Featured projects',head('featured repositories','05 projects')+anim(rect(32,60,170,3,sq[3])))
 for(const [i,project] of c.projects.entries()){
 const {name,repo,description,language,tags}=project
 const lines=description.match(/.{1,47}(?:\s|$)|\S+/g)
 let x=32
 const tagsSvg=tags.map(tag=>{const w=tag.length*10+22;const s=rect(x,202,w,32,sq[0],5)+txt(x+11,224,tag,16);x+=w+9;return s}).join('')
 await card('project-'+i,630,257,name+' · '+description,head('~/'+repo,language,630)+rect(595-language.length*9-20,29,10,10,data?.languages[language]?.color||({TypeScript:'#3178c6',JavaScript:'#f1e05a',Python:'#3572a5','C++':'#f34b7d'})[language])+txt(32,110,name,34)+lines.map((l,j)=>txt(33,147+j*26,l.trim(),19,muted)).join('')+anim(tagsSvg,i*.15)+loop(12,k=>anim(rect(540+k%4*16,188+Math.floor(k/4)*16,12,12,sq[(k*7+i)%5]),k*.09)))
 }
 for(const [id,label,icon] of [['source','Source','GitHub'],['demo','Live demo','Live Demo'],['docs','Docs','Docs']]){
  await card('action-'+id,200,56,label,anim(logo(icon,18,15,25),0)+txt(58,36,label,21))
 }
 for(const [i,p] of c.projects.entries())if(p.credit){
  await card('credit-'+i,630,40,p.credit,anim(rect(16,15,8,8,sq[2],2))+txt(36,26,p.credit,16,muted)+txt(602,26,'↗',16,muted))
 }
 for(const [i,name] of Object.keys(c.social).entries())await card('social-'+i,300,80,'Contact Naman · '+name,anim(logo(name,23,23,34),.2)+txt(76,48,name,24)+txt(263,46,'↗',19,muted))
 await card('footer',1280,114,'git push origin main · Everything up-to-date.',txt(32,48,'$ git push origin main',23)+txt(32,85,'Everything up-to-date.',18,muted)+loop(42,i=>anim(rect(445+i*19,49,14,19,sq[2+i%3],3),i/27)))
}
// GitHub rewrites anchors around picture elements. A single adaptive SVG
// keeps each linked image and its destination together after sanitization.
for(const id of Object.keys(titles).filter(id=>/^(project|action|credit|social)-/.test(id))){
 const [light,dark]=['light','dark'].map(theme=>fs.readFileSync(dir+id+'-'+theme+'.svg','utf8'))
 const opening=light.slice(0,light.indexOf('>')+1)
 fs.writeFileSync(dir+id+'.svg',opening+'<title>'+esc(titles[id])+'</title><style>.night{display:none}@media(prefers-color-scheme:dark){.night{display:inline}.day{display:none}}</style><g class="day">'+light+'</g><g class="night">'+dark+'</g></svg>\n')
}
let parts=['hero','about','stack'].map(id=>picture(id,100))
parts.push(picture('stats',49)+' '+picture('languages',49),picture('calendar',100),picture('snake',100),picture('featured',100))
const projectCell=(p,i)=>{
 const actions=[['source',p.url],['demo',p.demo],['docs',p.url+'/blob/main/'+p.doc]]
 const buttons=actions.map(([id,url])=>picture('action-'+id,33,url)).join('')
 const credit=p.credit?'<br>'+picture('credit-'+i,100,p.url+(p.license.startsWith('#')?'':'/')+p.license):''
 return picture('project-'+i,100,p.url)+'<br>'+buttons+credit
}
const rows=[]
for(let i=0;i<c.projects.length;i+=2){
 const pair=c.projects.slice(i,i+2)
 if(pair.length===1)rows.push('<tr><td colspan="2" align="center"><table width="50%"><tr><td>'+projectCell(pair[0],i)+'</td></tr></table></td></tr>')
 else rows.push('<tr>'+pair.map((p,j)=>'<td width="50%" valign="top">'+projectCell(p,i+j)+'</td>').join('')+'</tr>')
}
parts.push('<table>'+rows.join('')+'</table>')
parts.push(Object.entries(c.social).map(([name,url],i)=>picture('social-'+i,23,url)).join(' '),picture('footer',100))
fs.writeFileSync('README.md',parts.join('\n\n')+'\n')
const content=parts.map(s=>'<section>'+s.replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2">$1</a>')+'</section>').join('\n')
fs.writeFileSync('profile/preview.html',fs.readFileSync('profile/preview-template.html','utf8').replaceAll('{{user}}',esc(c.username)).replaceAll('{{name}}',esc(c.name)).replace('{{content}}',content))
