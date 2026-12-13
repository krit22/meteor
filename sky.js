const sky = (() => {
  const view = document.querySelector('#view')
  const canvas = document.querySelector('#stars')
  const ctx = canvas.getContext('2d')
  const bg = document.querySelector('#panorama').getContext('2d')
  const picture = new Image()
  const random = Math.random
  const tau = Math.PI*2
  const clamp = (v, min, max) => Math.max(min, Math.min(max,v))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let w,h,span,yaw=0,tilt=0,target=0,rise=0,active=false,drag=null
  let time=0,last=0,next=1,heart=-10
  const stars = Array.from({length:2200}, () => {
    const a = random()*tau, b = random()*1.23
    return {x:Math.sin(a)*Math.cos(b),y:Math.sin(b),z:Math.cos(a)*Math.cos(b),r:.4+random()**5*1.6,phase:random()*tau}
  })
  const guides = []
  const meteors = []

  // A wraparound landscape below a rotating dome of stars.
  function landscape(){
    if (!picture.naturalWidth) return
    const offset = yaw / Math.PI
    const tile = Math.floor(offset)
    const x = (w-span)/2 - (offset-tile)*span
    const y = tilt*h
    bg.fillStyle='#020a28'
    bg.fillRect(0,0,w,h)
    for(let i=-1;i<=2;i++){
      const left = x+i*span
      if(left>w || left+span<0) continue
      bg.save()
      bg.translate(left, y)
      if((i+tile)%2){bg.translate(span,0);bg.scale(-1,1)}
      bg.drawImage(picture,0,0,span+1,h)
      bg.restore()
    }
    if(y>0){
      const fade=bg.createLinearGradient(0,y,0,y+h*.22)
      fade.addColorStop(0,'#020a28')
      fade.addColorStop(1,'#020a2800')
      bg.fillStyle=fade
      bg.fillRect(0,y-1,w,h*.22+2)
    }
  }
  function resize(){
    w=view.clientWidth; h=view.clientHeight; span=Math.max(w,h*1.55)
    const dpr=Math.min(2,devicePixelRatio,2300/Math.max(w,h))
    for(const c of [ctx,bg]){
      c.canvas.width=w*dpr; c.canvas.height=h*dpr
      c.scale(dpr,dpr)
    }
    landscape()
  }
  picture.onload=landscape
  picture.src='assets/night.webp'
  resize()
  window.addEventListener('resize',resize)

  function move(dx,dy){
    target+=dx*Math.PI/span
    rise=clamp(rise+dy/h,0,.60)
  }
  view.onpointerdown=e=>{
    if(!active) return
    view.setPointerCapture(e.pointerId)
    drag=e
  }
  view.onpointermove=e=>{
    if(!drag || drag.pointerId!==e.pointerId) return
    move(drag.clientX-e.clientX,e.clientY-drag.clientY)
    drag=e
  }
  view.onlostpointercapture=()=>drag=null
  view.onwheel=e=>{
    if(active && !e.ctrlKey) {
      e.preventDefault()
      move(e.deltaX || e.deltaY,0)
    }
  }
  window.addEventListener('keydown',e=>{
    if(!active || document.querySelector('dialog[open]')) return
    if(e.key==='ArrowLeft') move(-90,0)
    if(e.key==='ArrowRight') move(90,0)
    if(e.key==='ArrowUp') move(0,80)
    if(e.key==='ArrowDown') move(0,-80)
  })

  const glow=document.createElement('canvas')
  glow.width=glow.height=80
  const brush=glow.getContext('2d')
  const gradient=brush.createRadialGradient(40,40,0,40,40,40)
  for(const [p,c] of [[0,'#ffffff'],[.09,'#fff6eced'],[.27,'#bbddff60'],[1,'#87acff00']]) gradient.addColorStop(p,c)
  brush.fillStyle=gradient
  brush.fillRect(0,0,80,80)
  function shine(x,y,s){
    ctx.drawImage(glow,x-s,y-s,2*s,2*s)
  }
  function dome(){
    const cy=Math.cos(yaw),sy=Math.sin(yaw)
    const pitch=.36+tilt*.89
    const cp=Math.cos(pitch),sp=Math.sin(pitch)
    const f=span/Math.PI
    ctx.fillStyle='#fff'
    for(const s of stars){
      const z=s.z*cy+s.x*sy
      const depth=z*cp+s.y*sp
      if(depth<=.15) continue
      const x=w/2+(s.x*cy-s.z*sy)*f/depth
      const y=h/2-(s.y*cp-z*sp)*f/depth
      if(x<0 || x>w || y<0 || y>h*(.61+tilt)) continue
      ctx.globalAlpha=.62+.36*Math.sin((reduced?0:time*1.7)+s.phase)
      if(s.r>1.65) shine(x,y,s.r*4)
      ctx.fillRect(x,y,s.r,s.r)
    }
    ctx.globalAlpha=1
    if(!active) return
    guides.forEach((el,i)=>{
      const x=(.19+i*.305-yaw*span/(Math.PI*w))%1.22
      const xx=x<-.1?x+1.22:x
      const y=h*([.34,.52,.24,.43][i]+tilt*.41)
      el.style.transform='translate('+xx*w+'px,'+y+'px)'
      el.hidden=xx<.045 || xx>.955 || y<78 || y>h-114 || time-heart<4
    })
  }
  function shoot(x=.18+random()*.95,y=.1+random()*.44,age=0,power=1){
    meteors.push({x:x*w,y:y*h,start:time-age,life:1.25+random()*.8,
      len:Math.min(w*.32,h*.43)*(.5+random()*.57)*power, angle:-.37-random()*.40, power})
  }
  function trails(){
    for(let i=meteors.length-1;i>=0;i--){
      const m=meteors[i], t=(time-m.start)/m.life
      if(t>=1){meteors.splice(i,1);continue}
      if(t<0) continue
      ctx.save()
      ctx.translate(m.x,m.y)
      ctx.rotate(m.angle)
      ctx.translate((.4-t)*m.len*1.6,0)
      ctx.globalAlpha=Math.min(1,t*5,(1-t)*3)
      const tail=ctx.createLinearGradient(0,0,m.len,0)
      tail.addColorStop(0,'#fffdfa')
      tail.addColorStop(.22,'#e0efffd9')
      tail.addColorStop(1,'#9dc3ff00')
      ctx.fillStyle=tail
      for(const r of [1,3,7]){
        ctx.beginPath()
        ctx.moveTo(0,-r*m.power)
        ctx.lineTo(m.len,0)
        ctx.lineTo(0,r*m.power)
        ctx.fill()
        ctx.globalAlpha*=.23
      }
      ctx.globalAlpha=Math.min(1,t*5,(1-t)*3)
      shine(0,0,16*m.power)
      ctx.restore()
    }
  }
  function makeHeart(){
    const t=time-heart
    if(t>4) return
    const size=Math.min(w,h)*.009
    ctx.globalAlpha=Math.min(1,4-t)
    for(let i=0;i<100 && i<100*t;i++){
      const a=i*tau/100
      const x=w/2+size*16*Math.sin(a)**3
      const y=h*.39-size*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))
      shine(x,y,5+3*Math.sin(time*4+i*2))
      ctx.fillStyle='#ffcede'
      ctx.fillRect(x-1,y-1,2,2)
    }
    ctx.globalAlpha=1
  }
  function frame(now){
    requestAnimationFrame(frame)
    if(document.hidden || now-last<15) return
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    if(!reduced || active) time+=dt
    if(Math.abs(target-yaw)+Math.abs(rise-tilt)>.0001){
      const blend=reduced?1:1-Math.exp(-13*dt)
      yaw+=(target-yaw)*blend
      tilt+=(rise-tilt)*blend
      landscape()
    }
    if(time>next){
      shoot()
      next=time+(active?.34:.95)*(random()+.68)*(reduced?3:1)
    }
    ctx.clearRect(0,0,w,h)
    dome()
    trails()
    makeHeart()
  }
  shoot(.77,.24,.67,1.19)
  shoot(.18,.34,.56,.75)
  requestAnimationFrame(frame)
  return {
    guides,
    enter(){
      active=true
      for(let i=0;i<6;i++) shoot(random()*.88+.15,.12+random()*.4,-.4-i*.27,1.25)
    },
    back(){
      active=false
      heart=-10
      rise=target=yaw=tilt=0
      landscape()
    },
    wish(){heart=time;shoot(.6,.32,0,1.6)}
  }
})()
