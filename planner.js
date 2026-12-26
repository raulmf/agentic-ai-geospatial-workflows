// Distances use a fictional local plane with one unit per metre.
const Civic = (() => {
  const sites = [
    ['Market Square',360,300], ['Canal Road',460,300], ['Station Lane',620,300],
    ['Garden Walk',190,160], ['West Gate',80,300], ['East Pier',620,460],
    ['Library Street',360,160], ['South Park',190,460], ['North Bridge',460,65]
  ].map(([name,x,y],id)=>({name,x,y,id}))
  // Six monthly counts per site. The last month is June.
  const counts = [[3,4,0,4,2,5],[0,2,0,0,0,3],[0,0,0,0,0,12],
    [1,2,1,1,1,2],[0,0,0,0,0,0],[1,1,1,0,0,1],[0,0,1,0,0,0],
    [0,0,0,2,0,1],[0,0,0,0,1,0]]
  const types = ['Footpath','Roadworks','Roadworks','Lighting','Lighting',
    'Roadworks','Lighting','Footpath','Footpath']
  const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
  function plan(prompt) {
    const s = normalize(prompt)
    const goals = [
      ['recurrence',/recurr|repeat|pattern|patron|repetid/],
      ['access',/deliver|loading|freight|repart|mercanc|descarga/],
      ['nearby',/near|around|within|buffer|cerca|radio|alrededor/]
    ].filter(([,re])=>re.test(s)).map(([k])=>k)
    if(goals.includes('access') && goals.includes('nearby')) goals.splice(goals.indexOf('nearby'),1)
    const names=sites.filter(site=>s.includes(normalize(site.name)))
    const distances=[...s.replace(/,/g,'.').matchAll(/(\d+(?:\.\d+)?)\s*(km|kilometros?|kilometers?|metres?|metros?|meters?|m)\b/g)]
    if (goals.length!==1 || names.length>1 || distances.length>1 ||
        /-\s*\d/.test(s) || /\b(miles?|millas?|feet|ft)\b/.test(s)) return null
    if (goals[0]==='recurrence') return names.length||distances.length ? null : {tool:'recurrence'}
    if (!names.length || !distances.length) return null
    const [,v,u]=distances[0], radius=Number(v)*(u.startsWith('k')?1000:1)
    if (radius<1 || radius>1000) return null
    return {tool:goals[0],origin:names[0].id,radius}
  }
  function run(p, data=counts) {
    if (!p || !['recurrence','nearby','access'].includes(p.tool)) throw Error('Unknown action')
    const all=p.tool==='recurrence', origin=sites[p.origin]
    if (!all && (!Number.isInteger(p.origin)||!origin||!Number.isFinite(p.radius)||p.radius<1||p.radius>1000)) throw Error('Invalid area')
    if (!Array.isArray(data)||data.length!==sites.length) throw Error('Invalid snapshot')
    return sites.map((site,i)=>{
      const row=data[i]
      if (!Array.isArray(row)||row.length!==6||!row.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000)) throw Error('Invalid counts')
      return {...site,type:types[i],distance:all?0:Math.hypot(site.x-origin.x,site.y-origin.y),
        months:row.filter(Boolean).length,june:row[5],total:row.reduce((a,b)=>a+b,0)}
    }).filter(r=>all?r.months>=4:r.distance<=p.radius&&r.june>0&&(p.tool!=='access'||r.type==='Roadworks'))
      .sort((a,b)=>all?b.months-a.months||b.total-a.total:a.distance-b.distance)
  }
  return {sites,counts,plan,run}
})()
if(typeof module!=='undefined') module.exports=Civic

