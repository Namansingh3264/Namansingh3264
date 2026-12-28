import { readFile, mkdir, writeFile, rename } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url)))
const cli = process.argv.includes('--gh')
if (!process.env.GITHUB_TOKEN && !cli) {
  console.log('Set GITHUB_TOKEN to refresh public activity. Your saved cards are preserved.')
  process.exit(0)
}
const query = `query($login:String!, $after:String, $issues:String!) {
 publicIssues:search(type:ISSUE,query:$issues){issueCount}
 user(login:$login) { followers {totalCount} contributionsCollection {
 totalCommitContributions totalPullRequestContributions totalIssueContributions
 contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } } }
 repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],isFork:false) {
 pageInfo {hasNextPage endCursor} nodes {stargazerCount languages(first:100) {
 pageInfo {hasNextPage} edges {size node {name color}} } } } } }`
let after=null, data, repositories=0, stars=0
const languages={}
do {
 const body=JSON.stringify({query,variables:{login:config.username,after,issues:"is:public is:issue author:"+config.username}})
 let result
 if(cli) result=JSON.parse(execFileSync('gh',['api','graphql','--input','-'],{input:body,encoding:'utf8'}))
 else {
  const response=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'},body})
  if(!response.ok) throw Error('GitHub request failed: '+response.status)
  result=await response.json()
 }
 if(result.errors) throw Error(result.errors.map(e=>e.message).join(', '))
 const user=result.data.user
 data??={...user.contributionsCollection,followers:user.followers.totalCount,publicIssues:result.data.publicIssues.issueCount}
 for(const repo of user.repositories.nodes){
  repositories++; stars+=repo.stargazerCount
  if(repo.languages.pageInfo.hasNextPage) throw Error('Language response incomplete. Preserving previous snapshot.')
  for(const {size,node} of repo.languages.edges){
   languages[node.name]??={bytes:0,color:node.color||'#888888'}
   languages[node.name].bytes+=size
  }
 }
 after=user.repositories.pageInfo.hasNextPage?user.repositories.pageInfo.endCursor:null
}while(after)
await mkdir('profile/data',{recursive:true})
await writeFile('profile/data/github.tmp',JSON.stringify({...data,repositories,stars,languages}))
await rename('profile/data/github.tmp','profile/data/github.json')
