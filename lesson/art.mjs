// Original vector cut-outs, shared by the playing table and the exported story sheet.
const ink='#192f50',paper='#fff7df',gold='#ffd467',rose='#ff876d',blue='#80dced',teal='#7ee3b6',purple='#c7afff'
const fill=(d,f,s=ink,w=3)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
const line=(d,s=ink,w=3)=>fill(d,'none',s,w)
const dot=(x,y,r,f,s='none',w=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const oval=(x,y,a,b,f,s='none',w=3)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const wrap=(a,what)=>'<g transform="'+a+'">'+what+'</g>'
const svg=(box,body,cls='')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" aria-hidden="true" focusable="false" class="'+cls+'">'+body+'</svg>'
const star=(x,y,s,f=gold)=>wrap('translate('+x+' '+y+') scale('+s+')',fill('M0-17Q3-3 14 0Q3 3 0 17Q-3 3-14 0Q-3-3 0-17Z',f,'none'))
const rolePaths=[
 '<circle cx="12" cy="12" r="9"/><path d="M8 10v1m8-1v1m-7 4q3 3 6 0M12 3l-1 3"/>',
 '<path d="M12 22C10 19 4 14 4 9a8 8 0 1 1 16 0c0 5-6 10-8 13Z"/><circle cx="12" cy="9" r="2.5"/>',
 '<path d="M14 2 4 14h7l-1 8 10-12h-7Z"/>',
 '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12M3 7l9 5 9-5M7 5l9 5"/>'
]
rolePaths.push(
 '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l5 2"/>',
 '<path d="M2 7h11q6-6 7 0q0 3-5 3M2 12h9M3 16h12q6 0 4 4q-2 2-4 0"/>',
 '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>',
 '<circle cx="14" cy="5" r="3"/><path d="m3 10 6 2 4-3 7 4M9 12l4 4 7-1M13 16l-5 5"/>',
 '<path d="M7 8a5 5 0 1 1 7 5q-2 1-2 3M12 20h.1"/>',
 '<circle cx="11" cy="13" r="9"/><circle cx="11" cy="13" r="4"/><path d="m11 13 9-9h-4m4 0v4"/>',
 '<path d="M5 22V3m0 1q5-3 8 0t7 0v10q-4 3-7 0t-8 0"/>',
 '<path d="m9 7 3-3a5 5 0 0 1 7 7l-3 3M15 17l-3 3A5 5 0 0 1 5 13l3-3M8 16l8-8"/>',
 '<path d="M3 4h18v13H9l-5 4v-4H3ZM8 9h8m-8 4h4"/>'
)
const misc={
 shield:'<path d="M12 2 21 6v5c0 5-3.5 9-9 11-5.5-2-9-6-9-11V6Z"/><path d="m8 12 3 3 5-6"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7Z" fill="currentColor"/>',
 pen:'<path d="M4 16 16 4q2-2 4 0t0 4L8 20l-5 1 1-5Zm10-10 4 4M4 16l4 4"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/>',
 stack:'<rect x="7" y="6" width="13" height="16" rx="3"/><path d="M15 2H7Q3 2 3 6v11M10 14h7m-3.5-3.5v7"/>',
 tick:'<path d="m4 13 5 5L20 6"/>',arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',back:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
 down:'<path d="M12 3v12m-5-5 5 5 5-5M4 14v6h16v-6"/>',
 pair:'<circle cx="8" cy="8" r="3.5"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M15 5a3.5 3.5 0 0 1 0 7m2 2q5 1 5 6"/>',
 robot:'<rect x="3" y="6" width="18" height="14" rx="5"/><path d="M12 2v4M8 11v2m8-2v2m-6 3h4M1 11v4m22-4v4"/>',
 x:'<path d="m5 5 14 14M19 5 5 19"/>',questions:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1"/>',
 again:'<path d="M4 5v6h6M4 11a8 8 0 1 1 1 6"/>',read:'<path d="M3 6h12v10H9l-5 4v-4H3ZM18 7q4 4 0 8M21 4q6 7 0 14"/>',
 crown:'<path d="M4 17 2 6l6 5 4-8 4 8 6-5-2 11H4Zm0 4h16"/>',
 zoom:'<path d="M5 12h14M12 5v14"/>'
}
export const icon=k=>svg('0 0 24 24','<g fill="none" stroke="currentColor" stroke-width="2.05" stroke-linejoin="round" stroke-linecap="round">'+(typeof k==='number'?rolePaths[k]:misc[k])+'</g>','sign')
const cheek=(x,y)=>oval(x,y,6,3.3,'#ffab91')
function head(i){
 if(i<0)return dot(0,0,32,purple,ink)+dot(-11,-2,4,ink)+dot(11,-2,4,ink)+line('M-8 9Q0 18 8 9')
 const k=i%8,face=i===13?paper:i===10?'#718097':[paper,paper,'#ffce79','#f79051',ink,'#d99a67','#fff1c8',teal][k]
 let ears=''
 if(k===0)ears=fill('M-23-16C-49-57-25-78-12-47L-5-20M7-22C7-74 40-72 27-33L21-16',face)+line('M-18-28L-25-48M17-28L21-48','#ffac99',6)
 if(k===1||k===5)ears=dot(-23,-19,12,k===1?ink:face,ink)+dot(23,-19,12,k===1?ink:face,ink)+dot(-23,-19,6,k===1?'#405484':'#e57e56')+dot(23,-19,6,k===1?'#405484':'#e57e56')
 if(k===2||k===3)ears=fill('M-30 0L-34-39-5-22H6L34-39 30 0Z',face)+fill('M-28-28L-15-19-27-12M28-28L15-19 27-12','#ffafa0','none')
 if(k===6)ears=oval(-30,0,12,25,'#a4725c',ink)+oval(30,0,12,25,'#a4725c',ink)
 if(k===7)ears=fill('M-21-18L-22-36-9-25 0-41 10-25 24-36 20-12Z',gold)
 let f=ears+fill('M-33 3Q-33-25-1-26Q32-27 33 3Q34 29 0 28Q-35 28-33 3Z',face)
 if(k===4)f+=fill('M0-6Q-21-28-27 3Q-29 24 0 24Q29 24 27 3Q22-27 0-6Z',paper,'none')
 if(k===3)f+=fill('M-30 5Q-19-1 0 14Q17-1 30 5Q28 24 0 26Q-26 25-30 5Z',paper,'none')
 if(k===1)f+=oval(-14,0,10,12,ink)+oval(14,0,10,12,ink)
 if(k===2)f+=line('M-30 5L-42 4M-30 10L-40 14M30 5L42 4M30 10L40 14M0-21V-15M-9-19V-15M9-19V-15',ink,2)
 if(k===5||k===6)f+=oval(0,11,12,9,paper)
 for(const x of [-13,13])f+=oval(x,0,3.4,5,k===1?paper:ink)+dot(x+1,-2,1.1,k===1?ink:paper)
 f+=cheek(-21,9)+cheek(21,9)
 f+=k===4?fill('M-6 7 0 4 6 7 0 12Z',gold,ink,1.8):line('M-7 10Q-3 15 0 9Q3 15 7 10',ink,2.1)+fill('M-3 5Q0 3 3 5L0 8Z',ink,ink,1.2)
 if(i===8)f+=line('M-32 10Q-44-9-33-28M32 10Q44-9 33-28',blue,4)+star(0,-22,.5)
 if(i===9)f+=fill('M-19-19V-33Q-36-39-21-46Q-19-51-10-50Q-1-60 9-51Q25-54 25-43Q33-38 19-33V-19Z',paper,ink,2.4)+line('M-17-27H17M-9-28V-35M9-28V-35',ink,2)
 if(i===10)f+=fill('M-24-28Q-1-49 24-28L18-20H-18Z',blue)+fill('M-19-21Q0-13 19-21L12-16H-12Z',ink)+dot(0,-28,4,gold)
 if(i===11)f+=dot(-13,0,11,'none',ink,2.2)+dot(13,0,11,'none',ink,2.2)+line('M-2 0H2M-24 0L-32-4M24 0L32-4',ink,2.2)
 if(i===12)f+=line('M24-29V-45L38-49V-34',ink,3.4)+oval(19,-29,6,4,gold,ink,1.8)+oval(33,-34,6,4,gold,ink,1.8)
 if(i===13)f+=line('M-15 24Q0 30 15 24',blue,4)
 if(i===14)f+=fill('M-22-18Q-18-42 5-36Q21-35 24-17Z',gold,ink,2)+line('M-6-35L-5-20M8-34V-20M-23-27Q0-31 20-25',ink,1.7)+fill('M-9-17Q9-10 30-16L14-20Z','#c27a3b',ink,2)
 if(i===15)f+=line('M-36-22l-8-5M-34-31l-4-5M32-28l7-7',blue,3)
 return f
}
export function robot(size='bot'){
 return svg('0 0 80 72',line('M40 23V8')+dot(40,8,5,gold,ink,2)+
 fill('M12 24Q12 17 26 17H54Q68 17 68 31V47Q68 61 54 61H26Q12 61 12 47Z',rose)+
 fill('M18 36Q18 26 32 26H48Q62 26 62 36V40Q62 51 49 51H31Q18 51 18 40Z',ink)+
 dot(5,39,4,gold,ink,2)+dot(75,39,4,gold,ink,2)+oval(29,37,3,5,paper)+oval(50,37,3,5,paper)+
 line('M36 41q4 5 8 0',blue,2)+line('M26 65h8m12 0h8',ink,5),size)
}
function prop(n){
 if(n<0)return fill('M-29-20H29V20H-29Z',paper)+wrap('rotate(42) scale(.66)',prop(15))+star(23,-15,.52)
 const a=n%16
 if(a===0)return oval(0,13,34,7,blue,ink)+fill('M-26-3H26V13Q0 22-26 13Z','#f69f77')+
   fill('M-26-11Q0-21 26-11V3Q20 11 13 3Q6 11-1 3Q-7 10-14 3Q-20 10-26 3Z',paper)+dot(1,-17,6,'#fe6258',ink,2.2)+line('M1-22Q2-29 9-29',ink,2)+line('M-22 10Q0 16 22 10',paper,3)
 if(a===1)return fill('M-32 1H32L20 16H-17Z',rose)+fill('M-1 0V-29L21-3H-1Z',paper)+line('M-27 22q8-5 17 0t17 0t17 0',blue,4)
 if(a===2)return fill('M0-29L8-10 29-8 14 6 18 26 0 17-18 26-14 6-29-8-8-10Z',gold)+dot(-6,1,2,ink)+dot(6,1,2,ink)+line('M-3 7q3 4 6 0',ink,1.7)
 if(a===3||a===11)return line('M0 19V-9','#214c42',5)+(a===3?fill('M-29 8-15-8H-24L0-34 24-8H15L29 8Z',teal):Array.from({length:6},(_,k)=>wrap('rotate('+k*60+' 0 -10)',dot(0,-23,8.5,rose,ink,2))).join('')+dot(0,-10,9,gold,ink,2))
 if(a===4||a===7||a===8||a===14){
   const color=a===4?'#ed9d5a':a===7?teal:a===8?gold:purple
   let art=dot(0,0,23,color,ink)
   if(a===4)art+=dot(0,-3,21,'#f8a4b7',ink,2)+dot(0,-2,8,ink)+line('M-16-8l3 4M8 12l4-2M5-18l-2 4',paper,3)
   if(a===7)art+=line('M-13-17Q-24 0-13 17M0-20Q-8 0 0 20M13-17Q5 0 13 17','#18856b',3)
   if(a===8)art+=dot(8,-10,6,rose)+dot(12,6,4,rose)+dot(-11,4,6,rose)+dot(-8,-11,4,rose)
   if(a===14)art+=wrap('rotate(-18)',line('M-23-6Q-54 8 0 7Q53 7 23-6',gold,5))
   return art
 }
 if(a===5)return line('M0-24V14Q-4 27-10 17',ink)+fill('M-30-3Q-27-25 0-25Q25-25 30-3L20-6 10-2 0-6-10-2-20-6Z',rose)+line('M-10-4Q-9-20 0-25M10-4Q9-20 0-25',ink,2)
 if(a===6)return wrap('rotate(28)',fill('M-7 12-16 30 0 22 16 30 7 12Z',rose)+fill('M0-32Q19-16 11 17H-11Q-19-16 0-32Z',paper)+dot(0,-6,7,blue,ink,2)+fill('M-7 19L0 36 7 19Z',gold))
 if(a===9)return dot(0,1,22,blue,ink)+line('M-15-18H15M-14 22H14',ink,4)+fill('M-13 4Q-4-7 5 1L13-4V10L5 5Q-4 13-13 4Z',rose,ink,1.8)+dot(-6,3,1.5,ink)
 if(a===10)return fill('M-29 4 28-20 11 21-2 9-11 14-10 6Z',paper)+line('M-10 6 28-20-2 9',ink,2)
 if(a===12)return line('M0-8V21M-13 21H13',ink,5)+fill('M-12-22H12L23 3H-23Z',gold)
 if(a===13)return fill('M-17-21H-2V3Q11 1 10 13H-17Z',rose)+fill('M1-16H16V8Q29 7 28 17H1Z',gold)
 return wrap('rotate(37)',fill('M-6-27H6V18L0 30-6 18Z',gold)+line('M-6-19H6',rose,5))
}
function planet(x,y){
 return wrap('translate('+x+' '+y+') rotate(-19)',dot(0,0,17,rose,ink,2.5)+line('M-15-4Q-39-1-23 4Q4 9 23 4Q39-2 15-4',gold,4)+line('M-4-11h7',paper,2.2))
}
const hill=fill('M-38 23L-6-29 11-7 19-16 39 23Z',paper)+fill('M-6-29L-16-12-9-15-5-7 4-14Z',blue)
const shack=fill('M-29-4L0-28 29-4V25H-29Z',paper)+fill('M-36-4L0-33 36-4 29 1 0-21-29 1Z',rose)+fill('M-7 25V4H7V25Z',gold)
const wave=fill('M-37 21Q-16-38 28-21Q10-20 13-5Q23 9 37-1Q36 18 22 23Z',blue)+line('M-22 15Q-16-5-2-10',paper,3)
const cloud=fill('M-22 17C-45 18-47-10-25-9C-18-31 12-34 15-8C39-17 47 16 23 17Z',paper)
const pin=fill('M0 34C-12 18-24 6-24-9A24 24 0 1 1 24-9Q24 7 0 34Z',rose)+dot(0,-9,9,paper,ink)
const neutral=fill('M6-34-25 5-4 7-7 33 26-9 3-11Z',gold)+star(28,16,.48,ink)+star(-25,-16,.48,ink)
function placeArt(k){
 switch(k){
  case 0:return dot(0,0,28,'#ccc3ef',ink)+dot(-8,-10,9,'#a78bc8')+dot(8,13,6,'#9a8cd0')+dot(16,-8,4,'#b8a3dd')+star(30,-21,.6)
  case 1:return wrap('translate(0 -10) scale(.8)',wave)+fill('M-20 18Q-7 5 9 15L22 6V29L9 21Q-7 30-20 18Z',rose)+dot(-10,16,2,ink)
  case 2:return cloud+line('M-20 26h28M17 26h9',ink,2.3)
  case 3:return wrap('scale(1.1)',prop(3))+wrap('translate(0 -1) scale(.64)',shack)+line('M-13 17V32M-4 17V32M-13 23H-4M-13 29H-4',ink,2.5)
  case 4:return dot(13,-15,13,gold,ink)+fill('M-37 21Q-23-20 10 6Q23-5 37 21Z','#ffce7d')+line('M10 6Q6 12 0 16',ink,2)
  case 5:return prop(1)
  case 6:return wrap('rotate(-22)',fill('M-40-13H40V13H-40Z',blue)+line('M-29-13V13M29-13V13M-40 0H40',ink,2)+fill('M-12-23H12V23H-12Z',paper)+dot(0,0,8,blue,ink)+line('M0-23V-32')+dot(0,-33,3,rose))
  case 7:return wrap('translate(-16 3) scale(.78)',prop(3))+wrap('translate(12 5)',prop(3))
  case 8:return shack+line('M8-20V-33H18V-12',ink,4)
  case 9:return dot(-12,-11,14,gold,ink)+fill('M-35 6Q-16-1 0 7T35 7V22H-35Z',blue)+line('M-9 15q8-4 17 0',paper,2)
  case 10:return dot(0,0,27,'#f29272',ink)+line('M-19-10L-6-14M-13 11 13 2M10-13H18','#b84735',5)+star(29,-24,.45,ink)
  case 11:return wrap('translate(-12 0) scale(.83)',prop(11))+wrap('translate(16 10) scale(.6)',prop(11))+line('M-31 24Q-11 16 29 24','#208868',4)
  case 12:return fill('M-26-5H26Q26 25 16 25H-16Q-26 25-26-5Z',rose)+line('M-34 0H-26M26 0H34M-30-10H30M-7-11V-17H7V-11',ink,4)+line('M-12-21q-6-6 0-11M12-21q6-6 0-11',ink,2.5)
  case 13:return line('M-20 11V-15Q-19-32-5-20M6 11V-15Q8-32 20-20M-19-7H6M-19 2H6',ink,4)+line('M-33 14q7-6 16 0t17 0t17 0t16 0M-29 24q8-6 15 0t17 0t17 0','#339dd6',4)
  case 14:return hill
  case 15:return fill('M-36 22-26-12-12 9-4-29 5 6 27-21 24 7 38 2 34 22Z',teal)
  default:return pin
 }
}
function verb(k){
 switch(k){
  case 0:return fill('M-31-26H31V27H-31Z',rose)+fill('M-24-6H24V19H-24Z',ink)+dot(-16,-16,4,paper)+dot(-2,-16,4,paper)+line('M-14 10q13-17 28 0Z',gold,4)
  case 1:return wrap('rotate(28)',fill('M-24-6H17Q13 15-4 15Q-19 15-24-6Z',paper)+line('M17-5L36-15',ink,5)+dot(-6,-19,7,rose,ink,2)+line('M-35 7Q-20 29 2 25',ink,2.4))
  case 2:return wrap('rotate(12)',prop(15))+line('M-34 22Q-18 9 0 21',ink,2.5)
  case 3:return dot(-7,-7,20,blue,ink,4)+line('M8 8L28 27',ink,9)+line('M-19-9q0-8 9-10',paper,4)
  case 4:return fill('M0-30-26-4H-9V13H9V-4H26Z',teal)+line('M-27 24H27',ink,5)
  case 5:return fill('M0-34Q-40 18 0 28Q39 19 0-34Z',blue)+line('M-11 5q-2 8 7 11',paper,4)+star(24,-15,.65,ink)
  case 6:return fill('M-33-15H-18L-11-23H11L18-15H33V22H-33Z',paper)+dot(0,3,15,blue,ink)+dot(0,3,8,ink)+dot(21,-7,3,rose)
  case 7:return fill('M-35-7Q0-36 35-7Q0 27-35-7Z',paper)+dot(0,-7,12,blue,ink)+line('M-28-29L28 25',ink,6)
  case 9:return dot(-1,-16,11,rose,ink)+line('M-31-24l5 8M29-27l-6 10M0-38v5',ink,3)+fill('M-26 0Q-12 18 5 11L24-3Q38-3 29 10L11 28H-14L-32 10Q-38 3-26 0Z',gold)
  case 11:return fill('M0 23Q-38 0-25-19Q-10-33 0-18Q10-33 25-19Q38 0 0 23Z',rose)+line('M-35 0Q-28 23-9 14M35 0Q28 23 9 14',ink,4)
  case 13:return fill('M0-20H28V18H0Z',blue)+line('M-32 9L-7 9V-12M-33-17H-13M-19-23L-13-17L-19-11M35-12v28',ink,3.3)
  case 15:return fill('M-25-15H25V25H-25Z',gold)+line('M-26-5H26M-7 2H7M-30-23H18M12-30L19-23L12-16',ink,3)
  case 8:return fill('M-26-10H26V26H-26Z',rose)+fill('M-31-13H31V-3H-31Z',gold)+line('M0-13V26',ink,3)+line('M0-12Q-30-36-15-36Q-4-34 0-12Q7-32 17-31Q32-27 0-12',ink,3)
  case 10:return wrap('rotate(42)',fill('M-6 32V0Q-25-12-10-30L-7-14H7L10-30Q25-12 6 0V32Z',blue)+dot(0,24,2.7,ink))
  case 12:return fill('M-28-13H28L32 28H-32Z',gold)+line('M-13-6V-18Q0-39 13-18V-6',ink,4)+dot(0,10,5,rose)
  case 14:return line('M-23 24L7-7',ink,8)+star(13,-14,1.18,'#ec9e30')+star(-17,-21,.48,ink)+star(25,9,.52,ink)
  default:return neutral
 }
}
const heart=fill('M0 23Q-38 0-25-19Q-10-33 0-18Q10-33 25-19Q38 0 0 23Z',rose)
function mini(c){
 const i=c.art
 if(c.custom)return wrap('rotate(34)',fill('M-9-32H9V14L0 31-9 14Z',gold)+line('M-9-22H9',rose,8))+star(-24,-17,.56,ink)
 switch(c.part){
  case 0:return wrap('scale(.87) translate(0 '+(i%8===0?14:i===9?10:5)+')',head(i))
  case 1:return placeArt(i)
  case 2:return verb(i)
  case 3:return wrap('scale(1.08)',prop(i))
  case 4:return dot(0,0,30,gold,ink)+dot(0,0,23,paper,ink,2)+line('M0-16V0L13 8',ink,4.5)+dot(0,0,4,rose,ink,2)+star(31,-23,.55,ink)
  case 5:return line('M-34-15H2Q13-15 13-24Q12-34 2-30M-31-3H22Q43-3 32-17M-37 10H6Q19 10 19 20Q18 34 4 26',ink,4)+star(-21,27,.61,rose)
  case 6:return star(1,0,1.9,'#dd9650')+star(-23,-18,.64,ink)+star(29,18,.74,ink)+star(25,-27,.4,rose)
  case 7:return wrap('rotate(-21)',dot(3,-22,9,gold,ink)+line('M2-11L-6 6-25 27M-6 6L7 10 20 26M-25-14L-6-4 19-7 23-20',ink,5.5))+star(-31,7,.49,rose)
  case 8:return dot(0,0,28,blue,ink)+line('M-10-9Q-8-21 4-18Q16-15 10-6L3 0Q0 2 0 7',ink,4)+dot(0,17,3.5,ink)
  case 9:return dot(-4,3,27,paper,ink)+dot(-4,3,17,rose,ink)+dot(-4,3,7,paper,ink)+line('M-5 5L30-31M16-17V-31M16-17H31',ink,4)
  case 10:return line('M-17 29V-30',ink,5)+fill('M-17-27Q-5-33 5-25Q16-18 29-25V2Q15 10 3 3Q-6-3-17 2Z',rose)+star(6,-12,.55,paper)+line('M-30 30H-5',ink,4)
  case 11:return wrap('rotate(-45)',fill('M-16-11H-4Q16-11 16 5Q16 16 3 16H-16Q-39 16-39 1Q-39-11-16-11Z',blue)+fill('M14-11H23Q39-11 39 2Q39 16 24 16H8Q-10 16-10 2Q-10-11 14-11Z',gold)+line('M-19 2H20',ink,5))
  case 12:return fill('M-33-26H33V17H-3L-22 31V17H-33Z',teal)+line('M-21-11H21M-21 2H7',ink,4)
 }
}
export const illustration=c=>svg('-48 -41 96 83',mini(c),'word-art')
const backCard=fill('M-24-34H24Q29-34 29-29V29Q29 34 24 34H-24Q-29 34-29 29V-29Q-29-34-24-34Z','#5675bd',ink,2.7)+
 fill('M-22-27H22V27H-22Z','#203c71',paper,1.5)+star(-13,-17,.37,paper)+star(15,18,.38,gold)+wrap('scale(.61)',prop(6))
export function deckArt(){return svg('-45 -46 90 92',wrap('translate(-6 4) rotate(-16)',backCard)+wrap('translate(1 2) rotate(-3)',backCard)+wrap('translate(7 -3) rotate(12)',backCard),'deck-art')}
export function explorer(){
 const body=fill('M-21 21Q-43 23-53 39Q-56 46-40 47L-25 37L-25 61H25L25 34Q39 50 47 42Q54 33 32 20L19 13Z',paper)+
 fill('M-26 18Q-1 30 26 18V30Q0 40-26 29Z',rose)+dot(0,48,10,blue,ink,2)+star(0,48,.55,paper)
 return svg('0 0 192 124',planet(30,35)+star(180,68,.64)+star(153,18,.43,paper)+star(12,88,.49,paper)+
 wrap('translate(107 64) rotate(-12)',body+head(0))+wrap('translate(52 101) rotate(-14) scale(.55)',backCard)+
 fill('M-8 132Q88 99 203 128Z',purple),'explorer')
}
export function logo(){return svg('0 0 80 80',wrap('translate(40 40) rotate(13)',dot(0,0,34,'#263f70',ink,3)+prop(6))+star(11,19,.54,rose)+star(68,53,.62,paper))}
