import {examples} from './packages/core/examples.mjs'
import {schema} from './packages/core/index.mjs'
import {writeFileSync} from 'node:fs'
const save=(f,v)=>writeFileSync(f,JSON.stringify(v,null,2)+'\n')
save('packages/core/schema.json',schema)
for(const [name,d] of Object.entries(examples))save('examples/'+name+'.json',d)
