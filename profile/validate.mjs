import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {XMLValidator} from 'fast-xml-parser'
const files=fs.readdirSync('profile/cards')
assert.equal(files.length,63)
const readme=fs.readFileSync('README.md','utf8')
assert.doesNotMatch(readme,/<(?:picture|table)\b/)
const images=[...readme.matchAll(/<img [^>]*src="profile\/cards\/([\w-]+)\.svg"/g)]
assert.equal(images.length,33)
for(const [,id] of images){
 assert(!/-(dark|light)$/.test(id))
 const svg=fs.readFileSync('profile/cards/'+id+'.svg','utf8')
 assert.match(svg,/@media\(prefers-color-scheme:dark\)/)
 for(const theme of ['dark','light'])assert(svg.includes(fs.readFileSync('profile/cards/'+id+'-'+theme+'.svg','utf8').trim()))
}
for(const file of files){
 const svg=fs.readFileSync('profile/cards/'+file,'utf8')
 assert.equal(XMLValidator.validate(svg),true,file)
 assert.match(svg,/font\/woff2;base64,d09GMg/)
 assert.match(svg,/prefers-reduced-motion:reduce/)
 assert.doesNotMatch(svg,/<(?:foreignObject|script|image)\b|:hover|url\(https?:/i)
 await sharp(Buffer.from(svg)).resize({width:640}).png().toBuffer()
}
console.log(files.length+' themed SVGs validated and rasterized.')


