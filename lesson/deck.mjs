// Each card has a stable identifier, a grammatical role and a hand-drawn illustration.
const rows=[
 [['小兔','the rabbit'],['熊貓','the panda'],['小貓','the kitten'],['小狐狸','the fox'],
  ['小企鵝','the penguin'],['小熊','the bear'],['小狗','the puppy'],['小龍','the dragon'],
  ['太空兔','a space bunny'],['熊貓廚師','a panda chef'],['黑貓船長','the cat captain'],['狐狸博士','the fox scientist'],
  ['企鵝歌手','a singing penguin'],['大白熊','a polar bear'],['小狗偵探','the dog detective'],['飛龍','a flying dragon']],
 [['在月球上','on the moon'],['在海底','under the sea'],['在雲端','in the clouds'],['在樹屋裏','in a tree house'],
  ['在沙漠裏','in the desert'],['在船上','on a boat'],['在太空站裏','in a space station'],['在森林裏','in the forest'],
  ['在屋頂上','on a rooftop'],['在岸邊','by the sea'],['在火星上','on Mars'],['在花園裏','in the garden']],
 [['烤了','baked'],['撈起了','scooped up'],['畫了','drew'],['找到了','found'],
  ['舉起了','lifted'],['沖洗了','washed'],['拍下了','photographed'],['藏起了','hid'],
  ['送出了','gave away'],['接住了','caught'],['修好了','fixed'],['抱住了','hugged'],
  ['買了','bought'],['推走了','pushed away'],['變出了','conjured up'],['搬走了','carried away']],
 [['一個蛋糕','a cake'],['一艘小船','a boat'],['一顆星星','a star'],['一棵樹','a tree'],
  ['一個甜甜圈','a doughnut'],['一把雨傘','an umbrella'],['一架火箭','a rocket'],['一個西瓜','a melon'],
  ['一塊薄餅','a pizza'],['一個魚缸','a fish tank'],['一架飛機','a plane'],['一朵花','a flower'],
  ['一盞燈','a lamp'],['一對水靴','a pair of boots'],['一個星球','a planet'],['一支鉛筆','a pencil']],
 [['昨天','yesterday'],['今天早上','this morning'],['昨晚','last night'],['上星期','last week'],['日落時','at sunset'],['午飯後','after lunch'],['天亮時','at dawn'],['放學後','after school']],
 [['小心地','carefully'],['興奮地','excitedly'],['悄悄地','quietly'],['慢慢地','slowly'],['神氣地','proudly'],['開心地','happily'],['笨拙地','clumsily'],['匆忙地','hurriedly']],
 [['戴着草帽的','wearing a straw hat'],['睡眼惺忪的','rubbing sleepy eyes'],['穿着雨衣的','wearing a raincoat'],['背着書包的','carrying a schoolbag'],['戴着眼鏡的','wearing glasses'],['披着紅斗篷的','wearing a red cape'],['抱着枕頭的','hugging a pillow'],['拿着地圖的','holding a map']],
 [['翻了個筋斗','did a cartwheel'],['跳起舞來','started dancing'],['打了個噴嚏','sneezed'],['唱起歌來','started singing'],['轉了三個圈','spun around three times'],['打了個呵欠','yawned'],['跳了起來','jumped up'],['鞠了一個躬','took a bow'],['吹起口哨','whistled'],['哈哈大笑','burst out laughing'],['揮了揮手','waved'],['拍了拍手','clapped']],
 [['因為天黑了','because it was dark'],['因為鬧鐘響了','because the alarm rang'],['因為下起糖果雨','because it rained sweets'],['因為月亮不見了','because the moon vanished'],['因為快到午飯時間了','because it was nearly lunchtime'],['因為放假了','because it was a holiday']],
 [['為了逗笑月亮','to make the moon laugh'],['為了尋找寶藏','to find treasure'],['為了慶祝生日','to celebrate a birthday'],['為了嚇跑怪獸','to scare away a monster'],['為了吸引朋友的注意','to get a friend’s attention'],['為了試試魔法','to try out a spell']],
 [['連月亮也笑了','and even the moon laughed'],['星星都鼓起掌來','and the stars clapped'],['可是大家都睡着了','but everyone fell asleep'],['結果彩虹出現了','and a rainbow appeared'],['可是鬧鐘又響了','but the alarm rang again'],['小鳥也來湊熱鬧','and the birds joined in']],
 [['然後','and then'],['可是','but then'],['這時','and just then'],['接着','and next']],
 [['風箏飛走了','a kite flew away'],['貓頭鷹醒來了','an owl woke up'],['氣球爆開了','a balloon burst'],['鬧鐘響了','an alarm rang'],['彗星飛過了','a comet flew by'],['飛船降落了','a spaceship landed']]
]
export const cards=rows.flatMap((set,part)=>set.map((words,art)=>({words,part,art}))).map((card,id)=>({...card,id}))
export const group=part=>cards.filter(c=>c.part===part)
export const primary=part=>group(part)[0]
