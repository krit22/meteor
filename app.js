const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const hint = $('#hint')
let timer
function message(text,ms){
  clearTimeout(timer)
  hint.textContent=text
  hint.style.opacity=1
  timer=setTimeout(()=>hint.style.opacity=0,ms)
}
function openSky(open){
  document.body.classList.toggle('open',open)
  $('#letter').inert=open
  $('#explore').inert=!open
  if(open){
    sky.enter()
    message(matchMedia('(pointer:coarse)').matches?'Drag to explore · Tap a glowing star':'Drag or scroll to explore · Click a glowing star',9500)
    $('#back').focus({preventScroll:true})
    chime()
  }else{
    sky.back()
    $('#enter').focus({preventScroll:true})
  }
}
$('#enter').onclick=$('#ribbon').onclick=()=>openSky(true)
$('#back').onclick=()=>openSky(false)
$('#wish').onclick=()=>{
  sky.wish()
  chime()
  message('I hope your wish comes true ♡',4600)
}

// https://science.nasa.gov/solar-system/meteors-meteorites/geminids/
const facts=[
  ['A December date','Every December, Earth crosses a trail of dust left by an asteroid called Phaethon. Those tiny grains light up as they rush into our atmosphere.'],
  ['Written in the stars','Trace the streaks backward and they seem to meet in Gemini, the constellation of the twins. That’s how the Geminids got their name.'],
  ['A sky full of wishes','Under a very dark sky at the peak of the shower, you might see as many as 150 meteors in an hour. That’s a lot of wishes.'],
  ['A blink of light','A Geminid races into our atmosphere at about 35 kilometres a second. Lucky for you, I can make this little shower last all night.']
]
let index=0
function showFact(i){
  index=(i+facts.length)%facts.length
  $('#fact-title').textContent=facts[index][0]
  $('#fact').textContent=facts[index][1]
  $('#count').textContent=(index+1)+' / '+facts.length
  if(!dialog.open) dialog.showModal()
  tone(528+index*66,.055,1.6)
}
facts.forEach(([title],i)=>{
  const button=document.createElement('button')
  button.className='guide'
  button.setAttribute('aria-label',title)
  button.innerHTML='<svg viewBox="0 0 24 24"><use href="#spark"/></svg>'
  button.onclick=()=>showFact(i)
  $('#guides').append(button)
  sky.guides.push(button)
})
$('#next').onclick=()=>showFact(index+1)
$('#prev').onclick=()=>showFact(index-1)
$('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}

const full=$('#full')
full.hidden=!document.fullscreenEnabled
full.onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{full.hidden=true}
}
document.onfullscreenchange=()=>{
  const active=!!document.fullscreenElement
  full.setAttribute('aria-pressed',active)
  full.setAttribute('aria-label',active?'Exit full screen':'Full screen')
}

let audio,playing=false,beat=0,loop
const sound=$('#sound')
const AudioEngine=window.AudioContext || window.webkitAudioContext
sound.hidden=!AudioEngine
function tone(frequency,volume,seconds,delay=0){
  if(!playing)return
  const t=audio.currentTime+delay
  const osc=audio.createOscillator()
  const gain=audio.createGain()
  osc.frequency.value=frequency
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+seconds*.11)
  gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t+seconds)
}
function chime(){
  ;[440,659.25,880,1108.73].forEach((f,i)=>tone(f,.043,3,i*.16))
}
function music(){
  const base=[146.83,110,123.47,98][beat%4]
  tone(base,.069,10)
  tone(base*1.5,.043,9,.6)
  tone([440,329.63,369.99,293.66][beat%4],.034,6,1.7)
  beat++
}
sound.onclick=()=>{
  if(!audio) audio=new AudioEngine()
  playing=!playing
  if(playing){
    audio.resume()
    music()
    loop=setInterval(music,5150)
  }else{
    clearInterval(loop)
    audio.suspend()
  }
  sound.setAttribute('aria-pressed',playing)
  sound.setAttribute('aria-label',playing?'Mute sound':'Turn sound on')
}
document.addEventListener('visibilitychange',()=>{
  if(playing) document.hidden?audio.suspend():audio.resume()
})
