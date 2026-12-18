// Version arrays share edition indexes. A null page is a gap, never a value to forward-fill.
export function series(archive, number) {
  if (!Object.hasOwn(archive.lights,number)) return []
  const versions = archive.lights[number]
  return archive.editions.map((edition,i)=>{
    const version = versions.find(v=>v.pages[i] !== null)
    const page = version?.pages[i] ?? null
    const correction = page ? edition.corrections[page] : null
    return {edition,version,page,correction,i}
  })
}

export const signal = v => [v.rhythm,v.colour,v.period===null ? '' : v.period+'s'].filter(Boolean).join(' ')
export const colour = {G:'green',R:'red',W:'white',Y:'yellow'}
export function explain(v) {
  const [_,code,count] = v.rhythm.match(/^([A-Za-z]+)(?:\(([A-Z0-9]+)\))?$/)
  const c=colour[v.colour]
  if (code==='F') return 'Steady '+c
  const names={Fl:'Flashing',LFl:'Long flashing',Q:'Quick flashing',VQ:'Very quick flashing',
    Iso:'Equal light and dark',Oc:'Occulting',Mo:'Morse'}
  return names[code]+(count ? ' ('+count+')' : '')+' '+c+' · '+v.period+' s cycle'
}

const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,'').replace(/\s+/g,' ').trim()
export function index(archive) {
  return Object.keys(archive.lights).sort((a,b)=>Number(a)-Number(b)).map(number=>{
    const versions=archive.lights[number]
    const values=fn=>new Set(versions.map(fn))
    const recent=versions.reduce((a,b)=>latest(a)>latest(b)?a:b)
    const names=Array.from(values(v=>v.name))
    const terms=fold([number,...names,...values(v=>v.international)].join(' '))
    return {number,terms,name:recent.name,scan:versions.some(v=>v.pages[1]!==null),
      signal:values(signal).size>1,nameChange:names.length>1,
      height:values(v=>v.focalHeight).size>1,range:values(v=>v.nominalRange).size>1}
  })
}
function latest(v) {
  return v.pages.findLastIndex(p=>p!==null)
}

export function find(list, query, filter='any') {
  const text=fold(query).replace(/^ll\s*(?=\d)/,'')
  const hits=list.filter(r=>(filter==='any'||r[filter]===true) && r.terms.includes(text))
  return hits.sort((a,b)=>Number(b.number===text)-Number(a.number===text))
}

export function initial(rows,from,to) {
  const found=rows.filter(r=>r.page)
  if (!found.length) return null
  const first=found[0], last=found.at(-1)
  if (!from && !to) return [first,last]
  const a=found.find(r=>r.edition.issue===from), b=found.find(r=>r.edition.issue===to)
  if (!a||!b||a.i>b.i||(a.i===b.i && found.length>1)) return null
  return [a,b]
}

export function changes(a,b) {
  const result=[]
  for (const [field,label] of [['name','name'],['international','international number'],['rhythm','rhythm'],
    ['colour','colour'],['period','period'],['focalHeight','focal height'],['nominalRange','nominal range']]) {
    if (a[field]!==b[field]) result.push(label)
  }
  return result
}

// Split identical neighbouring entries when an edition is missing or is only front matter.
export function runs(rows) {
  const groups=[]
  for (const r of rows) {
    if (!r.page) continue
    const prior=groups.at(-1)
    if (prior && prior.last.i===r.i-1 && r.version===prior.last.version) {
      prior.last=r
    } else groups.push({first:r,last:r})
  }
  return groups
}

export function csv(archive, number,rows) {
  const lines=[['volume','ll_number','edition','coverage','pdf_page','last_correction','name','international_number',
    'rhythm','colour','period_s','focal_height_m','nominal_range_nm','source_pdf','retrieved','licence','attribution','warning']]
  for(const r of rows) {
    const {edition:e,version:v}=r
    lines.push([archive.volume,number,e.issue,e.kind==='intro'?'front matter':v?'indexed':'not indexed',r.page,
      r.correction,v?.name,v?.international,v?.rhythm,v?.colour,v?.period,v?.focalHeight,v?.nominalRange,e.url,
      archive.retrieved,archive.licence,archive.attribution,archive.warning])
  }
  return lines.map(line=>line.map(cell=>'"'+String(cell??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
