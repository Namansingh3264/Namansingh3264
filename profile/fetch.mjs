import { readFile, mkdir, writeFile, rename } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url)))
const cli = process.argv.includes('--gh')
if (!process.env.GITHUB_TOKEN && !cli) {
  console.log('Set GITHUB_TOKEN to refresh public activity. Your saved cards are preserved.')
  process.exit(0)
}
const query = `query($login:String!, $after:String, $issues:String!, $prs:String!, $merged:String!) {
 publicIssues:search(type:ISSUE,query:$issues){issueCount}
 publicPRs:search(type:ISSUE,query:$prs){issueCount}
 publicMergedPRs:search(type:ISSUE,query:$merged){issueCount}
 user(login:$login) { createdAt followers {totalCount} contributionsCollection {
 totalCommitContributions totalPullRequestContributions totalIssueContributions
 contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } } }
 repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],isFork:false) {
 pageInfo {hasNextPage endCursor} nodes {stargazerCount languages(first:100) {
 pageInfo {hasNextPage} edges {size node {name color}} } } } } }`
async function graphql(query, variables) {
 const body=JSON.stringify({query,variables})
 let result
 if(cli) result=JSON.parse(execFileSync('gh',['api','graphql','--input','-'],{input:body,encoding:'utf8'}))
 else {
  const response=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'},body})
  if(!response.ok) throw Error('GitHub request failed: '+response.status)
  result=await response.json()
 }
 if(result.errors) throw Error(result.errors.map(e=>e.message).join(', '))
 return result.data
}
let after=null, data, repositories=0, stars=0, createdAt
const languages={}
const authored='is:public author:'+config.username
do {
 const result=await graphql(query,{login:config.username,after,issues:authored+' is:issue',prs:authored+' is:pr',merged:authored+' is:pr is:merged'})
 const user=result.user
 createdAt=user.createdAt
 data??={...user.contributionsCollection,followers:user.followers.totalCount,publicIssues:result.publicIssues.issueCount,publicPRs:result.publicPRs.issueCount,publicMergedPRs:result.publicMergedPRs.issueCount}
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
// GitHub bounds a contribution collection to a year. Sum disjoint UTC
// windows for GitHub-credited commits, separately from authored PR search.
const now=new Date()
let creditedCommits=0
for(let year=new Date(createdAt).getUTCFullYear();year<=now.getUTCFullYear();year++){
 const from=new Date(Math.max(Date.parse(createdAt),Date.UTC(year,0,1))).toISOString()
 const to=new Date(Math.min(now.getTime(),Date.UTC(year+1,0,1)-1000)).toISOString()
 const result=await graphql(`query($login:String!,$from:DateTime!,$to:DateTime!){
   user(login:$login){contributionsCollection(from:$from,to:$to){totalCommitContributions}}
 }`,{login:config.username,from,to})
 const count=result.user.contributionsCollection.totalCommitContributions
 if(!Number.isSafeInteger(count)||count<0)throw Error('Incomplete commit contribution response')
 creditedCommits+=count
}
data.creditedCommits=creditedCommits
await mkdir('profile/data',{recursive:true})
await writeFile('profile/data/github.tmp',JSON.stringify({...data,repositories,stars,languages}))
await rename('profile/data/github.tmp','profile/data/github.json')
