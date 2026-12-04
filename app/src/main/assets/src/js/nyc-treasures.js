// Game catalogue. Weights describe each piece incl. its fixed fittings, in grams.
const collections = [
  ['keepsakes','街头纪念','everyday',[
  ['token','地铁代币','Subway token',5,12,1,'长岛市早期交通代币，留有流通磨损。'],
  ['watch','机械腕表','Mechanical watch',55,145,2,'钢壳机械机芯，表带的材质影响整表重量。'],
  ['compass','黄铜罗盘','Brass compass',90,310,2,'带翻盖的便携罗盘。'],
  ['camera','胶片相机','Film camera',420,1150,3,'金属机身与玻璃镜组。'],
  ['badge','珐琅徽章','Enamel badge',15,50,1,'老式珐琅胸徽。'],
  ['ring','银戒指','Silver ring',4,18,1,'抛光银质素圈。'],
  ['medal','绶带纪念章','Ribbon medal',24,100,2,'铸造章身配织物绶带。'],
  ['coin','桥景纪念币','Bridge coin',16,42,2,'币面压有桥梁浮雕。'],
  ['pin','珐琅别针','Enamel pin',4,18,1,'带金属针扣的小型珐琅饰品。'],
  ['lighter','金属打火机','Metal lighter',40,115,1,'可翻盖的金属机壳。'],
  ]],
  ['luxury','珠宝名品','luxury',[
  ['tourbillon','玫瑰金陀飞轮','Rose-gold tourbillon',82,168,11,'镂空陀飞轮机芯，玫瑰金表壳搭配皮带。'],
  ['chronograph','铂金计时腕表','Platinum chronograph',165,285,9,'午夜蓝计时盘，实心金属链带。'],
  ['pearls','南洋珍珠项链','South Sea pearls',45,150,7,'分级串联的珍珠，珠径影响整串重量。'],
  ['tiara','珍珠钻石皇冠','Pearl and diamond tiara',180,520,13,'镂空冠架上镶嵌珍珠与钻石。'],
  ['emerald','祖母绿吊坠项链','Emerald pendant',18,75,8,'阶梯切割的绿色主石配细链。'],
  ['earrings','红宝石耳坠','Ruby drop earrings',6,32,6,'成对拍卖，标重为一对耳坠的合计。'],
  ['bullion','投资金条','Gold bullion',250,2000,12,'实心金锭。相同体积下，金条比大多数首饰重。'],
  ['cuff','金豹手镯','Gold panther cuff',65,224,7,'带铰链的厚壁金质手镯。'],
  ['sapphire','蓝宝石鸡尾酒戒','Sapphire cocktail ring',8,34,6,'高戒托承托大颗蓝宝石。'],
  ['perfume','典藏沉香精油','Crystal flacon of oud oil',220,820,4,'沉香精油装在厚底水晶瓶中，单件标重包含瓶身与瓶塞。'],
  ['egg','珐琅彩蛋摆件','Enamel objet',280,1050,8,'蛋形金工摆件，底座计入单件重量。'],
  ['handbag','手工小牛皮提包','Calfskin handbag',520,1550,5,'全粒面小牛皮、金属扣和结构内衬。'],
  ]],
  ['city','都市旧藏','everyday',[
    ['punch','电车打票钳','Tram ticket punch',120,310,2,'握紧长柄，钳口就会在纸票上打出检票孔。'],
    ['opera','黄铜观剧镜','Opera glasses',130,310,3,'双筒短镜身配珠母装饰，中央旋钮调焦。'],
    ['hotelkey','旅馆房号钥匙','Hotel room key',28,118,1,'老旅馆的黄铜钥匙，菱形房牌也一并称重。'],
    ['calendar','珐琅翻页台历','Enamel flip calendar',165,530,2,'红色金属座里藏着两组可翻动的日期片。'],
    ['map','折叠地铁图','Pocket subway map',9,38,1,'线路套色印在薄纸上，折痕处能看到纸纤维。'],
    ['whistle','列车长铜哨','Conductor’s whistle',18,78,1,'小巧的黄铜哨身，尾端留着挂绳的圆环。'],
    ['taximeter','机械出租车计价器','Mechanical taxi meter',790,1800,3,'拨动红旗，机械字轮会回到起步价。'],
    ['bookend','悬索桥铸铁书挡','Cast-iron bridge bookend',480,1450,2,'桥塔和绷直的吊索铸在同一块厚底座上。'],
    ['harmonica','蓝调口琴','Blues harmonica',52,140,2,'木质琴格夹在两片金属盖板之间。'],
    ['record','七寸爵士唱片','Seven-inch jazz single',38,92,2,'小片黑胶配原纸套，侧光下能看到细密音轨。'],
    ['baseball','手缝棒球','Hand-stitched baseball',139,153,1,'奶油色皮革覆面，红线沿两片皮面交界处缝合。'],
    ['stopwatch','赛场机械秒表','Mechanical stopwatch',72,165,3,'白色大表盘顶端有计时按钮，外圈刻着秒数。'],
  ]],
  ['workshop','文房与工艺','everyday',[
    ['fountainpen','金尖墨水笔','Gold-nib fountain pen',16,48,3,'旋开黑漆笔帽，可见双色笔尖和细小的导墨槽。'],
    ['inkwell','钴蓝玻璃墨水瓶','Cobalt glass inkwell',120,450,2,'方形厚底瓶身与圆颈连成一体，足以稳放桌面。'],
    ['stamps','旅行邮票册','Travel stamp album',125,690,2,'浅色护页收着各埠邮票，册页厚薄决定重量。'],
    ['opener','羽形裁信刀','Feather letter opener',28,96,2,'窄长刀身刻着羽轴，老式信封能沿折边划开。'],
    ['journal','皮面旅行手记','Leather travel journal',135,580,1,'带扣皮带压住手缝书脊，纸页泛着淡黄。'],
    ['waxseal','黄铜火漆印章','Brass seal stamp',38,162,2,'木柄接圆形铜印面，底部图案以反向雕刻。'],
    ['cigarettecase','错金纹烟盒','Damascene case',78,245,3,'扁盒上镶细金丝，铰链内有压住内容物的弹片。'],
    ['compact','翻盖粉镜','Powder compact',52,175,2,'掌心大的圆盒展开后一边是镜子，一边是粉盘。'],
    ['knight','胡桃木骑士棋子','Walnut chess knight',18,89,2,'马首从整块木料刻出，底端配重便于棋子立稳。'],
    ['lightmeter','指针测光表','Analog light meter',95,285,3,'格栅后的光敏元件推动表针，电木外壳上有曝光刻盘。'],
    ['alarm','折叠旅行闹钟','Folding travel clock',95,320,2,'皮套展开就是支架，收起时能护住钟面。'],
    ['loupe','折叠鉴宝镜','Folding jeweller’s loupe',16,78,2,'小镜筒绕铆钉转进护壳，是老匠人的随身工具。'],
  ]],
  ['jewels','宝石首饰','luxury',[
    ['butterfly','紫晶蝴蝶胸针','Amethyst butterfly brooch',9,48,8,'深浅不同的紫晶拼出两对蝶翼，针扣藏在背后。'],
    ['tennis','钻石网球手链','Diamond tennis bracelet',11,52,10,'活动爪镶把一排钻石首尾相连，贴腕时能自然弯曲。'],
    ['jade','冰青翡翠圆镯','Jadeite bangle',39,112,9,'整料磨成圆环，透光处能看到青绿色纹理。'],
    ['cufflinks','缟玛瑙袖扣','Onyx cufflinks',9,40,6,'黑玛瑙配珠母镶面，成对称重、成对出售。'],
    ['opal','火彩欧泊吊坠','Opal pendant',8,42,8,'转动蛋面欧泊能看到游彩，克重包含吊坠和细链。'],
    ['signet','家徽金印戒','Gold signet ring',7,38,7,'平整戒面刻着反向家徽，可在火漆上压出正纹。'],
    ['haircomb','装饰艺术发梳','Art Deco hair comb',22,96,7,'几何形镶石梳背下伸出一排细长梳齿。'],
    ['hatpin','黑珍珠帽针','Black pearl hatpin',5,24,6,'深色珍珠嵌在细长金针的顶端，连同针帽称重。'],
    ['riviere','渐层蓝宝石颈链','Sapphire rivière necklace',28,128,12,'蓝宝石沿颈线由小到大排列，主石位于正中。'],
    ['peridot','橄榄石耳钉','Peridot stud earrings',3,18,5,'浅绿色刻面石嵌在小巧耳托中，标重为一对。'],
    ['cameo','红玉髓浮雕胸针','Carnelian cameo',12,75,7,'雕工利用双色石层留下浅色侧脸与暖红底色。'],
    ['watchchain','金质怀表链','Gold Albert chain',28,120,8,'T 形端扣可以穿过马甲扣眼，链尾扣住怀表。'],
  ]],
  ['objects','典藏器物','luxury',[
    ['pocketwatch','猎壳金怀表','Gold hunter watch',64,155,10,'表冠控制弹簧盖，合上时能保护白色表盘。'],
    ['deckclock','盒装航海钟','Boxed marine chronometer',740,1930,11,'木匣内的黄铜万向环让钟面能保持水平。'],
    ['beltbuckle','银丝腰带扣','Filigree silver buckle',45,155,5,'细银丝绞成花纹，扣针和扣框都计入重量。'],
    ['silverbullion','铸造银锭','Cast silver bar',100,1000,6,'银锭表面有浇铸流纹和成色戳印。'],
    ['flask','雕花银酒壶','Engraved silver hip flask',105,395,6,'壶身弯成贴身弧度，连杆将旋盖固定在壶口。'],
    ['musicbox','珐琅滚筒八音盒','Enamel music box',240,840,8,'掀开盒盖就能看见滚筒和一排长短不一的簧片。'],
    ['bronzehorse','铜铸立马','Bronze horse statuette',385,1550,7,'前蹄腾空的马与底座相连，表面保留棕色铜锈。'],
    ['geode','紫晶晶洞标本','Amethyst geode',180,1690,5,'岩壳切面露出紫晶簇；标重包含天然岩壳。'],
    ['shellclutch','珠母晚宴手拿包','Mother-of-pearl minaudière',160,560,8,'贝形硬壳拼出虹彩纹，金色铰链藏在包底。'],
    ['lacquer','莳绘叠盒','Gilded lacquer box',150,720,9,'三层黑漆盒上下叠合，盒面以金粉描出枝叶。'],
    ['porcelain','青花胆瓶','Blue-and-white porcelain vase',145,780,7,'细颈落在圆腹之上，釉下钴蓝纹沿器身铺开。'],
    ['celestial','黄铜天球仪','Brass celestial globe',230,1050,8,'星图绕过蓝色球面，黄铜子午圈托住倾斜转轴。'],
  ]],
];

export const treasures={};
export const treasureCollections=[];
export const treasurePools={everyday:[],luxury:[]};
for(const [sheet,label,pool,rows] of collections){
  const ids=[];
  for(const [slot,[id,name,en,min,max,worth,note]] of rows.entries()){
    treasures[id]={id,name,en,min,max,worth,note,sheet,slot};
    ids.push(id);
  }
  treasurePools[pool].push(...ids);
  treasureCollections.push({sheet,label,ids});
}
export const treasureIds=Object.keys(treasures);
export const formatMass=g=>g<1000?g+' g':Number((g/1000).toFixed(3))+' kg';
export const packageTare={small:310,medium:650,large:1120};
// Upper-exclusive bins keep neighboring readings on the same coarse scale.
const massEdges=[0,15,30,50,80,120,180,300,500,800,1200,2001];
export function massBand(grams){
  const i=massEdges.findIndex(edge=>edge>grams);
  return {low:massEdges[i-1],high:massEdges[i]};
}
export function formatBand({low,high}){
  if(low===0)return '< 15 g';
  return high<=1000?`${low}–${high} g`:`${low/1000}–${Math.min(high,2000)/1000} kg`;
}

export function pieceMassLimits(type,size){
  const {min,max}=treasures[type];
  const width=(max-min)/2;
  const start=min+width*size/2;
  return [start,start+width];
}
export function pieceGrams(type,size,roll){
  const [start,end]=pieceMassLimits(type,size);
  return Math.round(start+(end-start)*roll);
}
export function weighBag(bag){
  bag.kg=(bag.tareGrams+bag.contents.reduce((sum,item)=>sum+item.grams,0))/1000;
  return bag;
}
export function restoreBagWeights(bag){
  for(const piece of bag.contents)delete piece.guess; // Retire notes from v1.80 saves.
  if(bag.tareGrams!=null)return bag;
  bag.tareGrams=packageTare[bag.size];
  for(const item of bag.contents)item.grams=pieceGrams(item.type,item.size,.5);
  return weighBag(bag);
}
