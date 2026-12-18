import {series,index,find,signal,explain,initial,runs,changes,csv} from './model.mjs'

const $ = id=>document.getElementById(id)
const count = n=>n.toLocaleString('en-CA')
const month = value=>value.length===4 ? value :
  ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(value.slice(5))-1]+' '+value.slice(0,4)
function el(tag,text,cls) {
  const node=document.createElement(tag)
  if (text!==undefined) node.textContent=text
  if (cls) node.className=cls
  return node
}
function pageLink(edition,page,label='PDF p. '+page) {
  const a=el('a',label)
  a.href=edition.url+'#page='+page
  a.rel='noreferrer'
  return a
}
function dateOptions(control,choices,pick) {
  control.replaceChildren(...choices.map(r=>new Option(month(r.edition.issue),r.i)))
  control.value=String(pick.i)
  control.disabled=choices.length===1
}
function panel(id,row) {
  const {version:v,edition,page,correction}=row
  const body=$(id).querySelector('div')
  const list=el('dl',undefined,'data')
  for (const [label,value] of [
    ['Focal height',v.focalHeight===null?'—':v.focalHeight+' m'],
    ['Nominal range',v.nominalRange===null?'—':v.nominalRange+' NM'],
    ['Intl. number',v.international || '—']
  ]) {
    const item=el('div')
    item.append(el('dt',label),el('dd',value))
    list.append(item)
  }
  const source=el('p',undefined,'source')
  source.append(pageLink(edition,page),' · '+(edition.kind==='selection'?'Volume':'Section')+' corrected through '+month(correction))
  body.replaceChildren(el('p',v.name,'row-name'),el('p',signal(v),'sign'),el('p',explain(v)),list,source)
}

function launch(data,profiles) {
  const listings=index(data)
  let number,rows,pair,found
  const sourceList=$('directory')
  for (const edition of data.editions) {
    const li=el('li',undefined,'entry')
    const kept=count(edition.observations)
    const skipped=count(Object.values(edition.skipped).reduce((a,b)=>a+b,0))
    const detail=edition.kind==='intro'?'Introductory pages only':edition.kind==='selection'?
      kept+' checked scan entries':kept+' retained · '+skipped+' table rows skipped'
    li.append(pageLink(edition,1,month(edition.issue)+' · '+edition.pages+' pages'),el('span',detail),
      pageLink(edition,edition.dictionary,'Column guide p. '+edition.dictionary))
    sourceList.append(li)
  }
  function hash() {
    return '#'+new URLSearchParams({ll:number,from:pair[0].edition.issue,to:pair[1].edition.issue})
  }
  function render(write=true) {
    const [a,b]=pair
    const single=a.i===b.i
    if (write) history.replaceState(null,'',hash())
    $('manual').hidden=true
    $('feedback').textContent=''
    $('number').textContent='Atlantic LL '+number+' · '+found.length+(found.length===1?' indexed edition':' indexed editions')
    $('name').textContent=b.version.name
    $('profile').hidden=!Object.hasOwn(profiles,number)
    if (!$('profile').hidden) $('profile').href='../records/'+profiles[number]+'/'
    dateOptions($('from'),single?[a]:found.slice(0,-1),a)
    dateOptions($('to'),single?[b]:found.slice(1),b)
    $('end').hidden=single
    $('start').querySelector('label').firstChild.textContent=single?'Only indexed listing':'Earlier listing'
    panel('start',a)
    panel('end',b)
    const changed=changes(a.version,b.version)
    $('differences').textContent=single?'Only one indexed edition is available for this number.':
      changed.length?'The entries differ in '+new Intl.ListFormat('en-CA').format(changed)+'.':'The indexed fields match in both editions.'
    const international=a.version.international && b.version.international && a.version.international!==b.version.international
    const limits=[]
    if (international) limits.push('The international numbers differ. These listings could refer to different aids.')
    if (a.edition.kind==='selection' && !single) limits.push('No station tables here bridge the gap from 2009 to August 2023.')
    if (rows.some(r=>r.i>a.i && r.i<b.i && r.edition.kind==='monthly' && !r.page)) limits.push('At least one intervening month has no indexed entry.')
    if (!single && changed.length) limits.push('The editions alone cannot date a change on the water.')
    if (!single && !changed.length) limits.push('The same description in print cannot establish continuous operation.')
    $('limits').textContent=limits.join(' ')
    $('limits').hidden=!limits.length
    const segments=runs(rows)
    const buttons=segments.map(({first,last},i)=>{
      const btn=el('button')
      btn.type='button'
      const interval=month(first.edition.issue)+(last===first?'':' – '+month(last.edition.issue))
      btn.append(el('span',interval,'when'),el('span',first.version.name),el('span',signal(first.version)))
      if (first.i<=b.i && b.i<=last.i) btn.setAttribute('aria-current','true')
      btn.addEventListener('click',()=>{
        pair=i===0 ? [first,last===first ? found.at(-1) : last] : [segments[i-1].last,first]
        render()
        $('from').focus({preventScroll:true})
        $('number').scrollIntoView()
      })
      return btn
    })
    $('runs').replaceChildren(...buttons)
    $('run-label').textContent=segments.length===1?'Indexed editions':'How the listings compare over time'
  }

  function select(id,from,to,write=true) {
    number=id
    $('lights').value=id
    $('comparison').hidden=false
    for (const button of document.querySelectorAll('[data-ll]')) button.setAttribute('aria-pressed',String(button.dataset.ll===id))
    rows=series(data,id)
    found=rows.filter(r=>r.page)
    pair=initial(rows,from,to)
    $('notice').hidden=!!pair
    if (!pair) {
      pair=initial(rows)
      $('notice').textContent='Those editions cannot be paired for this listing. Showing its first and last indexed entries.'
    }
    $('timeline-title').textContent='Check all 33 editions for LL '+id
    $('observations').replaceChildren(...rows.map(({edition:e,version:v,page,correction})=>{
      const li=el('li',undefined,'entry')
      li.append(el('strong',month(e.issue)))
      if (v) {
        li.append(el('span',v.name+' · '+signal(v)+' · corrected through '+month(correction)),pageLink(e,page))
      } else {
        li.append(el('span',e.kind==='intro'?'No station table':e.kind==='selection'?'Outside the checked selection':'No indexed entry'),pageLink(e,1,'Open edition'))
      }
      return li
    }))
    render(write)
  }

  function options() {
    const hits=find(listings,$('query').value,$('filter').value)
    $('matches').textContent=count(hits.length)+(hits.length===1?' list number':' list numbers')+' of '+count(listings.length)
    $('lights').replaceChildren(...hits.map(h=>new Option('LL '+h.number+' · '+h.name,h.number)))
    $('lights').disabled=!hits.length
    return hits
  }
  function search() {
    const matches=options()
    if (matches.length) {
      select(matches[0].number)
    } else {
      $('comparison').hidden=true
      $('notice').hidden=false
      $('notice').textContent='No indexed matches. Try a shorter name or clear the comparison filter.'
      for(const button of document.querySelectorAll('[data-ll]')) button.setAttribute('aria-pressed','false')
    }
  }
  function clear() {
    $('query').value=''
    $('filter').value='any'
    options()
  }
  function restore() {
    if (location.hash && !location.hash.startsWith('#ll=')) return
    const q=new URLSearchParams(location.hash.slice(1))
    const id=q.get('ll')||'486'
    clear()
    if (Object.hasOwn(data.lights,id)) select(id,q.get('from'),q.get('to'),false)
    else {
      select('486',null,null,false)
      $('notice').textContent='That number is unavailable. Showing Peggy’s Cove Wharf.'
      $('notice').hidden=false
    }
  }

  $('query').oninput=search
  $('filter').onchange=search
  $('lights').onchange=()=>select($('lights').value)
  $('reset').onclick=()=>{clear();select('486')}
  for (const btn of document.querySelectorAll('[data-ll]')) btn.onclick=()=>{clear();select(btn.dataset.ll)}
  $('from').onchange=()=>{
    const a=rows[Number($('from').value)]
    pair=[a,pair[1].i>a.i ? pair[1] : found.find(r=>r.i>a.i)]
    render()
  }
  $('to').onchange=()=>{
    const b=rows[Number($('to').value)]
    pair=[pair[0].i<b.i ? pair[0] : found.findLast(r=>r.i<b.i),b]
    render()
  }
  $('share').onclick=async()=>{
    const link=location.origin+location.pathname+hash()
    try {
      await navigator.clipboard.writeText(link)
      $('feedback').textContent='Link copied.'
    } catch {
      $('manual').hidden=false
      $('manual').value=link
      $('manual').select()
      $('feedback').textContent='Copy the selected link.'
    }
  }
  $('save').onclick=()=>{
    const a=el('a')
    a.href=URL.createObjectURL(new Blob([csv(data,number,rows)],{type:'text/csv;charset=utf-8'}))
    a.download='atlantic-ll-'+number+'.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  window.addEventListener('hashchange', restore)
  if (location.hash && !location.hash.startsWith('#ll=')) {clear();select('486',null,null,false)}
  else restore()
  $('status').hidden=true
  $('workbench').hidden=$('editions').hidden=false
}

async function read(file) {
  const response=await fetch(file)
  if (!response.ok) throw new Error('Archive unavailable')
  return response.json()
}
Promise.all([read('./atlantic.json'), read('./profiles.json').catch(()=>({}))])
  .then(([data,profiles])=>launch(data,profiles))
  .catch(()=>{$('status').textContent='Unable to load the comparison. Open the catalogue or download the historical data below.'})
