const assert=require('node:assert/strict')
const read=name=>require('node:fs').readFileSync(__dirname+'/'+name,'utf8')
const nodes={svg:{},article:{},form:{}}
const doc={querySelector:s=>nodes[s],querySelectorAll:()=>[]}
const script=read('routes.html').split('<script>')[1].split('</script>')[0]
const act=new Function('document',read('tracks.js')+script+';return act')(doc)
for(const [command,result] of [
 ['List streets','Choose a buffer first'],['Buffer 25 m','Corridor ready'],
 ['List streets','2 streets'],['Buffer 40 m','Corridor ready'],['List streets','4 streets'],
 ['Ruta B','Route loaded'],['Listar calles','Choose a buffer first'],
 ['Corredor 35 m','Corridor ready'],['Calles','3 streets'],['Buffer 101 m','Use 1–100 m'],
 ['Reset','NO ROUTE'],['Buffer 5 m','Select Route A']
]){
 act(command)
 assert(nodes.article.innerHTML.includes(result),command)
}
console.log('Route workflow passed')
