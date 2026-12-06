const time = document.querySelector('#time')
const clock = document.querySelector('#clock')
const samples = [...clock.querySelectorAll('.sample')]
function read() {
  const tick = Number(time.value)
  const seconds = (tick / 10).toFixed(1)
  const states = samples.map(sample => {
    const name = sample.querySelector('a').textContent.split(',')[0]
    return name + (tick < Number(sample.dataset.lit) ? ' is lit' : ' is dark')
  })
  clock.style.setProperty('--cursor', (tick * 2) + '%')
  time.setAttribute('aria-valuetext', seconds + ' seconds')
  document.querySelector('#reading').textContent = seconds + ' s · ' + states.join(' · ')
}
time.addEventListener('input', read)
read()
clock.classList.add('scrub')
document.querySelector('#controls').hidden = false
