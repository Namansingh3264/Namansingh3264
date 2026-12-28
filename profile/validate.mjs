import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {XMLValidator} from 'fast-xml-parser'
const files=fs.readdirSync('profile/cards')
assert.equal(files.length,63)
for(const file of files){
 const svg=fs.readFileSync('profile/cards/'+file,'utf8')
 assert.equal(XMLValidator.validate(svg),true,file)
 assert.match(svg,/font\/woff2;base64,d09GMg/)
 assert.match(svg,/prefers-reduced-motion:reduce/)
 assert.doesNotMatch(svg,/<(?:foreignObject|script|image)\b|:hover|url\(https?:/i)
 await sharp(Buffer.from(svg)).resize({width:640}).png().toBuffer()
}
console.log(files.length+' themed SVGs validated and rasterized.')


