// Original text stays in the game data. Only displayed text is localized,
// so changing language leaves save fields, key bindings and asset IDs intact.
import {schmoozeText} from './pc-schmooze.js?v=0.64';
import schmoozeChinese from './pc-schmooze-zh.js?v=0.65.1';

const pairs = `
Long Island City · Manhattan · Central Park|长岛市 · 曼哈顿 · 中央公园
Central Park → Times Square → Brooklyn Bridge → Brooklyn → Manhattan Bridge → Times Square → Central Park.|中央公园 → 时代广场 → 布鲁克林大桥 → 布鲁克林 → 曼哈顿大桥 → 时代广场 → 中央公园。
Length: 26.2 km|长度：26.2 公里
Bonus race · Separate from the original five-course championship|特别赛 · 独立于原版五赛道晋级
Game Mode|游戏模式
Rider textures: Original|角色贴图：原版
Rider textures: 2×|角色贴图：2× 增强
Bike Studio|摩托工坊
Motorcycle appearance|摩托外观
Kawasaki · Green|川崎 · 绿黑
BMW · White/Blue/Red|宝马 · 白蓝红
Ducati · Red|杜卡迪 · 红白
Honda · TT Red/White|本田 · TT 红白
Yamaha · TT Blue/Orange|雅马哈 · TT 蓝橙
Suzuki · Blue/White/Cyan|铃木 · 蓝白青
Aurora Comet · Rainbow|霓虹彗星 · 五彩原创
Candy Cyclone · Candy colors|糖果飓风 · 缤纷原创
AURORA COMET|霓虹彗星
CANDY CYCLONE|糖果飓风
TT21 · Red/Blue/White racing livery|TT21 · 红蓝白赛车涂装
TT21 RACING|TT21 彩绘赛车
Left kick|左踢
Right kick|右踢
Attack preview angle|攻击观察角度
Rear view|正后方
Rear left|左后方
Rear right|右后方
Far left|左侧
Far right|右侧
TT27 · Orange/Black/White|TT27 · 橙黑白
TT1 · Blue/Red/White|TT1 · 蓝红白
TT27 ORANGE|TT27 橙黑赛车
TT1 BLUE|TT1 蓝红赛车
TT27 Orange Racing|TT27 橙黑赛车
TT1 Blue Racing|TT1 蓝红赛车
ORANGE / BLACK / WHITE / LIME|橙 / 黑 / 白 / 荧光绿
BLUE / RED / WHITE / YELLOW|蓝 / 红 / 白 / 荧光黄
Orange and black team livery · Number 27 · White and orange racing suit|橙黑车队涂装 · 27 号赛车 · 白橙赛车服
Blue and red team livery · Number 1 · Yellow and purple helmet|蓝红车队涂装 · 1 号赛车 · 黄紫头盔
TT5 · Black/Pink/Lime|TT5 · 黑粉荧光黄
TT32 · Black/Red/Silver|TT32 · 黑红银
TT5 BLACK PINK|TT5 黑粉赛车
TT32 BLACK RED|TT32 黑红赛车
TT5 Black Pink Racing|TT5 黑粉赛车
TT32 Black Red Racing|TT32 黑红赛车
BLACK / PINK / LIME|碳黑 / 亮粉 / 荧光黄
BLACK / RED / SILVER|碳黑 / 红 / 银
Carbon black and pink livery · Number 5 · Pink and white helmet|碳黑亮粉涂装 · 5 号赛车 · 粉白头盔
Black red and silver livery · Number 32 · Yellow and red helmet|黑红银赛车涂装 · 32 号赛车 · 黄红头盔
Eighteen motorcycles and matching riders, from real-world racing styles to colorful original concepts. Full riding, combat and recovery animations.|十八款摩托与配套骑手，涵盖实车风格与五彩原创造型，配齐骑行、攻击、摔车和扶车动作。
TT10 · Green/Red/White|TT10 · 绿红白
TT57 · Blue/Orange/White|TT57 · 蓝橙白
TT10 GREEN CLASSIC|TT10 绿红经典赛车
TT57 BLUE ORANGE|TT57 蓝橙赛车
TT10 Green Classic Racing|TT10 绿红经典赛车
TT57 Blue Orange Racing|TT57 蓝橙赛车
GREEN / RED / WHITE|绿 / 红 / 白
BLUE / ORANGE / WHITE|蓝 / 橙 / 白
Rounded TT fairings · Number 10 · Orange and white helmet|圆润 TT 整流罩 · 10 号赛车 · 橙白头盔
Blue orange and white livery · Number 57 · Orange and yellow helmet|蓝橙白赛车涂装 · 57 号赛车 · 橙黄头盔
TT35 · Mint/White/Carbon|TT35 · 青白碳黑
TT23 · Red/Black/Silver|TT23 · 红黑银
TT12 · Blue/White/Cyan/Purple|TT12 · 蓝白青紫
TT35 MINT WHITE|TT35 青白赛车
TT23 RED BLACK|TT23 红黑赛车
TT12 BLUE WHITE|TT12 蓝白彩绘赛车
TT35 Mint White Racing|TT35 青白赛车
TT23 Red Black Racing|TT23 红黑赛车
TT12 Blue White Racing|TT12 蓝白彩绘赛车
MINT / WHITE / CARBON|薄荷青 / 白 / 碳黑
RED / BLACK / SILVER|红 / 碳黑 / 银
BLUE / WHITE / CYAN / PURPLE|蓝 / 白 / 青 / 紫
Mint white and carbon livery · Number 35 · White and sky blue helmet|青白碳黑赛车涂装 · 35 号赛车 · 白蓝头盔
Scarlet red and carbon black livery · Number 23 · Yellow and red helmet|亮红碳黑赛车涂装 · 23 号赛车 · 黄红头盔
Blue white cyan and purple livery · Number 12 · Yellow accents and red boots|蓝白青紫赛车涂装 · 12 号赛车 · 荧光黄点缀与红色赛靴
TT21 Racing|TT21 彩绘赛车
Road racing livery|公路赛车涂装
RED / BLUE / WHITE / MAGENTA|红 / 蓝 / 白 / 洋红
Red and blue racing livery · Number 21 · Matching team leathers|红蓝多色赛车涂装 · 21 号赛车 · 配套车队赛车服
Aurora Comet|霓虹彗星
Candy Cyclone|糖果飓风
Original concept|原创概念车
Original colorful superbike|原创五彩仿赛
ORIGINAL & ROAD RACING|原创造型 / 公路竞速
Colorful rides.|五彩骑士。
CYAN / PINK / LIME / VIOLET|青 / 粉 / 柠檬黄 / 紫
CORAL / BLUE / VIOLET / WHITE|珊瑚橙 / 蓝 / 紫 / 白
Faceted fairings · Rainbow leathers · V-shaped tail light|多面整流罩 · 五彩赛车服 · V 形尾灯
Candy patchwork · Colorful racing leathers · Twin oval tail lights|糖果拼色 · 缤纷赛车服 · 双圆尾灯
Eleven motorcycles and matching riders, from real-world racing styles to colorful original concepts. Full riding, combat and recovery animations.|十一款摩托与配套骑手，涵盖实车风格与五彩原创造型，配齐骑行、攻击、摔车和扶车动作。
Loading motorcycle…|正在读取车型…
Motorcycle load failed. Select again to retry.|车型读取失败，请再次选择以重试。
HONDA|本田
YAMAHA|雅马哈
SUZUKI|铃木
CBR1000RR-R style|CBR1000RR-R 风格
YZF-R1 style|YZF-R1 风格
GSX-R1000R style|GSX-R1000R 风格
Honda CBR1000RR-R style|本田 CBR1000RR-R 风格
Yamaha YZF-R1 style|雅马哈 YZF-R1 风格
Suzuki GSX-R1000R style|铃木 GSX-R1000R 风格
TT RED / WHITE|TT 红 / 白
TT BLUE / ORANGE|TT 蓝 / 橙
BLUE / WHITE / CYAN|蓝 / 白 / 青
Red and white TT livery · Number 9 · Titanium side exhaust|红白 TT 涂装 · 9 号赛车 · 钛合金侧排气
Blue and orange TT livery · Number 57 · Sculpted tail|蓝橙 TT 涂装 · 57 号赛车 · 镂空车尾
Blue and white racing livery · Number 12 · Triangular tail light|蓝白赛车涂装 · 12 号赛车 · 三角尾灯
Six superbikes, inspired by your TT racing references. Distinct fairings, tail lights, racing leathers and full action sets.|根据你提供的 TT 赛事素材扩充为六款写实仿赛，配有不同的整流罩、尾灯、赛车服与完整动作。
Classic motorcycles|经典摩托
Full action sets are playable. Preview each action below or take a bike to the track.|完整动作已接入比赛。可在下方预览各个动作，也可以直接上赛道试驾。
Ride this bike →|驾驶这款车 →
186 FRAMES / PER BIKE|每款车型 / 186 张动作贴图
Every move, on the road.|每个动作，都能上赛道。
Preview action|预览动作
Riding|正常骑行
Cornering|左右压弯
Steering through the bend|左右转向（含侧后视角）
Preview view angle|观察方向
Left 15°|偏左 15°
Right 15°|偏右 15°
Left 30°|偏左 30°
Right 30°|偏右 30°
Left 45°|偏左 45°
Right 45°|偏右 45°
Racing tuck|高速伏身
Accelerating|加速起步
Stopping|停车撑脚
Punching|出拳攻击
Kicking|踢腿攻击
Chain swing|挥动链条
Club swing|挥动棍棒
Crash and get up|摔车与起身
Running left|向左跑步
Running right|向右跑步
Running towards camera|迎面跑步
Running to the bike|跑步找车
Pick up and remount|扶车与上车
Finish celebration|冲线举手
Animated rider and motorcycle preview|骑手与摩托动作预览
Loading animations…|正在读取动作贴图…
186 frames|186 张动作贴图
Playing|播放中
Animation load failed. Select a bike to retry.|动作读取失败，请重新选择车型重试。
Modern motorcycles could not load. Reload to retry.|现代摩托读取失败，刷新页面可重试。
Bike Studio · Road Rash|摩托工坊 · Road Rash
REAL-WORLD SUPERBIKES|写实公路赛车
Real bikes.|实车风格。
Road racing spirit.|公路竞速。
Kawasaki, BMW and Ducati-inspired superbikes, guided by your TT racing references. Realistic proportions, racing leathers and a forward riding tuck.|参照你提供的 TT 赛事图片，制作川崎、宝马和杜卡迪风格的仿赛车型，贴近实车比例、连体赛车服与伏身骑姿。
KAWASAKI|川崎
BMW|宝马
DUCATI|杜卡迪
Kawasaki-style green superbike and racing rider in side, rear and rear three-quarter views|川崎风格绿色仿赛与骑手的侧视、后视及后侧视图
BMW-style white blue and red superbike and racing rider in side, rear and rear three-quarter views|宝马风格白蓝红仿赛与骑手的侧视、后视及后侧视图
Ducati-style red superbike and racing rider in side, rear and rear three-quarter views|杜卡迪风格红色仿赛与骑手的侧视、后视及后侧视图
Ninja ZX-10R style|Ninja ZX-10R 风格
S 1000 RR style|S 1000 RR 风格
Panigale V4 style|Panigale V4 风格
Kawasaki Ninja ZX-10R style|川崎 Ninja ZX-10R 风格
BMW S 1000 RR style|宝马 S 1000 RR 风格
Ducati Panigale V4 style|杜卡迪 Panigale V4 风格
LIME GREEN / BLACK|川崎绿 / 黑
WHITE / BLUE / RED|白 / 蓝 / 红
DUCATI RED / WHITE|杜卡迪红 / 白
Lime green fairings · Black racing leathers · Road racing stance|川崎绿整流罩 · 黑绿赛车服 · 公路赛事骑姿
Motorsport colors · Full fairing · Matching racing suit|白蓝红赛车配色 · 全包围整流罩 · 配套连体赛车服
Italian red · Sculpted fairings · Low racing tuck|意大利红 · 雕塑感整流罩 · 低伏赛车姿态
Realistic vehicle studies|写实摩托造型研究
Back to game|返回游戏
MOTORCYCLE DESIGN LAB|现代摩托 · 造型实验室
Three bikes.|三款新车。
Three attitudes.|三种骑行态度。
Original modern motorcycle concepts with matching riders. Explore the side, rear and three-quarter views.|三款原创现代摩托，配套设计骑行服与头盔。查看侧面、正后方和后侧方的造型。
Design previews. Full racing animation sets are in development.|当前为造型设计稿，完整比赛动作贴图仍待制作。
Motorcycle concepts|摩托造型方案
Scarlet superbike|赤红 · 全包围跑车
Electric streetfighter|白青 · 电动街车
Graphite & copper|黑铜 · 机械街车
Built around the apex.|为弯心而生。
Electric. Exposed. Precise.|电驱动，机械感，利落线条。
Mechanical after dark.|属于夜色的机械美学。
SCARLET / CARBON|赤红 / 碳纤维
PORCELAIN / CYAN|瓷白 / 冰青
GRAPHITE / COPPER|石墨黑 / 古铜
Full fairing · Compact LED tail · Single-sided swingarm|全包围整流罩 · 短尾 LED 灯 · 单摇臂
Exposed chassis · Compact battery · Cyan light accents|外露车架 · 紧凑电池 · 冰青光带
Trellis chassis · Low exhaust · Twin LED tail strips|编织车架 · 低位排气 · 双条 LED 尾灯
Download transparent PNG ↗|下载透明 PNG ↗
IN GAME / 2× TEXTURES|已接入比赛 / 2× 贴图
A sharper original.|熟悉的身影，更细的边缘。
All 186 original rider and motorcycle frames now have doubled width and height, with diagonal edge refinement. Switch texture modes in the game to compare.|186 张原版骑手与摩托动作贴图，宽高各提升一倍，并细化斜线边缘。游戏中可即时切换贴图进行对比。
Original pixels|原版像素
2× edge refinement|2× 边缘增强
Independent design exploration|原创摩托造型探索
Thrash Mode|快速比赛
Big Game Mode|生涯模式
Mano-A-Mano|双人对决
Restroom|设置与存档
PC EDITION|PC 版
PC COURSE|PC 赛道
THRASH MODE|快速比赛
The arcade version of Road Rash. No character selection, no bike shop, no unnecessary gossip. Just pick a race and go.|直接选择赛道开赛，体验街机竞速。
The whole chimichanga. Five levels of head-splitting speed. Start by choosing an alias, complete with a smelly Rat Bike and a handful of cash.|完整的五级赛事生涯。从选择车手开始，带着一辆入门摩托和一笔启动资金上路。
It's a fury of head-to-head mayhem as you duke it out with your best friend. Or your worst enemy.|和好友一对一较量，在赛道上分个高下。
Take care of pressing business like game options, load and save features, that stuff.|调整游戏选项、存档和读档。
The City|都市
City|城市
The Peninsula|半岛
Pacific Highway|太平洋公路
Sierra Nevada|内华达山脉
Napa Valley|纳帕谷
Dodge nasty traffic and zombie pedestrians in the urban jungle.|穿过城市街道，躲开车流和横穿马路的行人。
Blast through the traffic-congested suburban wasteland.|在车流拥挤的郊区一路冲刺。
Face dead man curves and sheer cliff walls along the narrow coastal highway.|沿狭窄的海岸公路前进，小心急弯和峭壁。
Thunder through what's left of the great Northwestern timberland.|在西北部的林间公路飞驰。
Avoid mindless tourists as you sail over the rolling slopes of the wine country.|翻过葡萄酒乡的起伏坡道，注意路边游客。
Der Panzer Klub|装甲俱乐部
Olley's Skoot-A-Rama|奥利摩托车行
Go Home|回家
The Street|街道
Bulletin Board|赛事公告板
Schmooze|与车手闲聊
Let a fellow rider bend your ear a bit. Find out who's your friend and who hates your guts.|和其他车手聊聊，看看谁把你当朋友，谁又对你恨得牙痒痒。
Next rider|下一位车手
Hang out with your buds and pick up your next race.|和其他车手碰面，选一场新的比赛。
Check out the bikes at the shop.|去车行看看有哪些摩托。
Return to the game mode menu.|返回游戏模式菜单。
Sign up for one of the happening races in the area.|报名参加本地赛事。
Take a break from the road.|休息一下，调整设置或存档。
Head back outside.|回到街道。
Rat Bikes|入门摩托
Sport Bikes|运动摩托
Super Bikes|超级摩托
Showroom|展厅
Buy|购买
Exit|退出
Sold!|购买成功！
Choose a rider first.|请先选择车手。
Your current bike is included in this trade.|此交易包含现有摩托的折抵。
WAKE UP! You already own this bike.|你已经拥有这辆摩托。
IN YOUR DREAMS! Hit the road. You're scaring away the customers.|资金不足，暂时买不起这辆摩托。
CONGRATULATIONS! You've bought yourself a new bike. Keep the rubber side down!|恭喜买到新车！小心驾驶，别摔车。
Mechanized rodents of the urban jungle, they squeak, they crawl, and they leave droppings behind. Nearly disposable, Rat Bikes are perfect for the frequent crasher.|这些入门车又吵又慢，好在价格便宜，摔坏了也不心疼。
Featuring the fastest stock machines to hit the street, the Sport Bike class has something for everyone with a fat wallet and an addiction to blurred landscapes.|这里有最快的量产街车，适合预算充足、喜欢速度的车手。
The ultimate in high-tech exotic-ware, Super Bikes were conceived for the discerning few who favor functional insanity over more common strains of psychoses.|这些顶级摩托用上了最先进的技术，专为追求极限的车手打造。
A model bad boy, cruel and ruthless. Don't try to get on Axle's good side - he doesn't have one.|冷酷无情的坏小子。别指望和 Axle 套近乎，他对谁都不客气。
Don't be fooled by Bose's casual demeanor - his punch feels like a ten-car pileup on your head.|别被 Bose 随和的外表骗了，他的一拳像十辆车撞在一起。
A spoiled rich girl living on the edge. Treat Cyd right or she'll throw a tantrum in your face.|娇生惯养却爱冒险的富家女孩。惹恼 Cyd，她可会当场翻脸。
An ex-con with a death wish. Jon's daredevil style strikes fear in the hearts of seasoned riders.|Jon 曾经坐过牢，骑车不要命，连老车手见了都得让道。
A competitive and reckless retro-punk. Pearl lives for anarchy on the open road.|争强好胜的复古朋克。Pearl 最喜欢在公路上无拘无束地飞驰。
A psychotic with rabies. This former Long Island City resident is as hard as asphalt and twice as rough.|这位从长岛市来的车手性情狂躁，像柏油路一样硬，比柏油路还粗野。
Would've been the class clown if he hadn't dropped out. Voted “Most Likely to Die Young” by classmates.|如果没辍学，他本来会是班上的开心果。同学们说他最可能英年早逝。
Would've been the class clown if he hadn't dropped out. Voted Most Likely to Die Young by classmates.|如果没辍学，他本来会是班上的开心果。同学们说他最可能英年早逝。
Dropped on his head at an early age, Mike is a gonzo wild man: fearless, unpredictable, brain damaged.|Mike 小时候摔过头，如今胆大包天，谁也猜不出他下一步要干什么。
Load Game|读取存档
Save Game|保存游戏
Save Game As...|另存游戏…
Save Game As|另存游戏
Race Resolution|比赛画质
Player Level|比赛等级
Player Name|玩家昵称
Select Character|选择骑手
Jukebox|点唱机
Sound Mix|声音设置
Configure Input|键盘设置
Configure Gamepad|手柄设置
Load a previously saved game from disk.|读取之前保存的游戏。
Save a game in progress to the current save file.|把当前进度保存到手动存档。
Save a game in progress to disk.|将游戏进度导出为文件。
Toggle among Thrash Mode, Big Game Mode, and Mano-À-Mano Mode.|切换快速比赛、生涯模式或双人对决。
Run your race at the blazing speed of 320x240 or the stunning visual realism of 640x480.|选择比赛分辨率与显示方式。
Select the current level of play. The higher you go, the harder it gets.|选择比赛等级。等级越高，难度越大。
Select the name you wish to be known by.|设置比赛中显示的昵称。
Choose the character you want to portray during Big Game Mode.|选择生涯模式使用的骑手。
Select and sample from available background music or check out some exclusive rock videos.|试听歌曲或播放原版音乐视频。
Select volume levels for various sound effects and background sounds.|分别调节引擎、音效和音乐音量。
Customize the game by associating keyboard and joystick actions to game commands.|为游戏动作分配键盘和手柄按键。
Return to the game.|返回游戏。
Done|完成
Back|返回
Apply|应用
Save|保存
Track|曲目
Play|播放
Stop|停止
Playing|正在播放
Skip / 跳过|跳过
Music videos|音乐视频
Mute|静音
Sound effects|游戏音效
Player engine|玩家引擎
Music|音乐
Race display|比赛分辨率
Browser display|显示画质
高清显示 / High clarity|高清显示
原版像素 / Original pixels|原版像素
320x240 Full screen|320×240 全屏
320x240 Inset|320×240 嵌入
640x480 Full screen|640×480 全屏
Thrash level|快速赛等级
Big Game follows championship progression.|生涯模式的等级随赛事进度提升。
Nickname|昵称
Up to 18 English / Latin-1 characters. Leave empty to use the rider's name.|支持最多 18 个英语或 Latin-1 字符。留空则使用骑手名。
Browser defaults|浏览器默认键位
PC defaults|原版 PC 键位
Gamepad…|手柄…
Enable gamepad|启用手柄
Controller slot (0–15)|手柄端口（0–15）
Left / right|左右
Up / down|上下
Rotation|旋转轴
Refresh|刷新
PC joystick defaults|原版摇杆设置
None|无
POV up|方向帽上
POV right|方向帽右
POV down|方向帽下
POV left|方向帽左
Y axis −|Y 轴 −
X axis +|X 轴 +
Y axis +|Y 轴 +
X axis −|X 轴 −
R axis +|R 轴 +
R axis −|R 轴 −
Unassigned|未分配
Accelerate|加速
Brake|刹车
Turn left|左转
Turn right|右转
Lean left|左倾
Lean right|右倾
Nitro boost|氮气加速
Swing / weapon|挥击／武器
Kick|踢
Backhand / weapon|反手／武器
Dismount|下车
Initializing…|正在初始化
Loading game…|正在加载游戏…
Loading rules and game engine…|正在加载赛制和游戏核心…
Loading bikes, roads and textures…|正在加载车辆、道路和贴图…
Loading game resources…|正在读取游戏资源…
Loading course…|正在读取赛道资源…
Unable to start|无法启动
READY|就绪
Retry loading|重试加载
Retry course|重试赛道
Click or press Enter to start|点击或按 Enter 进入游戏
Confirm rider|确认骑手
Start race →|开始比赛 →
Main menu|主菜单
Paused|已暂停
Pause|暂停
Resume|继续
Resume race →|继续比赛 →
Restart ↻|重新开始 ↻
Fullscreen ⛶|全屏 ⛶
Fullscreen unavailable|全屏不可用
Sound unavailable|声音不可用
Drive|驾驶
Attack|攻击
Reset|重置
Retry race →|重新比赛 →
Next race →|选择下一场 →
Return to the club →|返回俱乐部 →
Return to main menu →|返回主菜单 →
All five championship levels cleared!|五级赛事全部通过！
Busted|被警察截停
Wrecked|摩托报废
Did not qualify · Top three advance|未通过 · 前三名取得资格
Insufficient funds, career restarted|资金不足，重置生涯
This mode is unavailable.|此模式暂不可进入。
Choose a track to preview|选择歌曲试听
Load browser save|读取浏览器存档
Choose a save file…|选择存档文件…
Save original .RRS (default)|保存原版 .RRS（默认）
Export encrypted backup|导出加密备份
Load a manual save, an encrypted backup, an original .RRS file or a legacy JSON backup.|读取手动存档，或导入加密备份、原版 .RRS 和旧版 JSON。
RRS is compatible with the original PC game. Encrypted backups also preserve browser settings and championship progress.|RRS 与原 PC 版互通。加密备份另外保留浏览器设置和通关记录。
Save: manual browser slot · Save Game As: original .RRS / encrypted backup|Save：浏览器手动存档 · Save Game As：原版 .RRS / 加密备份
Race music uses original tracks and samples, with browser GM instruments for missing parts.|比赛音乐使用原盘曲目和采样；缺失声部使用浏览器 GM 音色。
Browser instruments and license|浏览器音色来源与许可
High clarity adapts to high-resolution displays. 320×240 keeps the original pixel effect.|高清显示适配高分辨率屏幕。选择320×240时保留原版像素效果。
Choose an action and press a key. Esc cancels; P / Esc pauses, R restarts. Reassigning a steering key clears its pair.|选择动作后按键。Esc 取消；P / Esc 暂停，R 重置。转向占用键重新分配时会清除原转向组，请重新设置左右键。
Browser: Q / E lean, N nitro, F dismount. PC: Home / PageUp lean, N nitro, D dismount. Nitro is available on equipped bikes only.|Browser：Q / E 倾身、N 氮气、F 下车；PC：Home / PageUp 倾身、N 氮气、D 下车。氮气仅限原版带氮气的车型。
Press a controller button, then select Refresh. Axis numbers vary by controller; disconnecting releases all inputs.|按手柄按钮让浏览器识别，再点击 Refresh。轴编号依手柄而异；断开连接会释放输入。
Press a key… (Esc to cancel)|按键…（Esc 取消）
Clear|清除
Settings saved.|设置已保存。
Sound settings updated.|声音设置已更新。
Controller status refreshed.|手柄状态已刷新。
Controller disabled.|手柄未启用。
Controller disabled; choose a slot and bindings before enabling it.|手柄未启用；可选择端口和按键后启用。
Controller not detected at this slot. Press a controller button and select Refresh.|尚未检测到该端口的手柄；按手柄按钮后点 Refresh。
Loading race music…|正在读取比赛音乐…
Done.|完成。
Action incomplete.|操作未完成。
This setting is unavailable.|该设置尚未接入。
Game resources are still loading. Try again shortly.|游戏资源仍在读取，请稍后重试。
Select a rider in Big Game first.|请先在 Big Game 确认角色。
No manual save. Save first or choose a backup file.|没有手动存档，请先保存或选择备份文件。
Career loaded. Select Done to return to the street.|已读取生涯，Done 返回街道。
Original RRS career and rival relationships loaded. RRS does not include browser settings or championship completion. Select Done to return to the street.|已读取原版 RRS 生涯及对手关系。RRS 不含浏览器设置与通关记录；Done 返回街道。
Career and rival relationships saved to the manual browser slot.|生涯与对手关系已保存到本浏览器手动存档。
Original RRS save exported.|已导出原版 RRS 存档。
Encrypted career backup exported.|已导出加密生涯备份。
Thrash level updated. Big Game progress is unchanged.|Thrash 等级已更新；Big Game 生涯保持原进度。
Could not load or decode the original music video.|原版音乐视频读取或解码失败。
Original music video finished.|原版音乐视频已结束。
The game requires WebGL2. Try a browser with WebGL2 support.|当前浏览器未提供 WebGL2。请使用支持 WebGL2 的浏览器再试。
Graphics context lost. Reload the page to recover.|图形上下文已丢失，请刷新页面重新载入。
Road Rash menus|Road Rash 启动与菜单
Original Road Rash cutscene|Road Rash 原版过场
Game modes|游戏模式选项
Select rider|选择骑手
Street locations|街道地点
Club menu|俱乐部菜单
Bike categories|车店分类
Select a bike|选择摩托
Buy or exit|购买或离开
Settings options|Restroom 选项
Original tracks|原版歌曲
Select course|选择赛道
Race view|比赛画面
Race instruments|比赛仪表
Game canvas, drive using configured controls|游戏画面，用配置的键盘按键驾驶
Use the original level 5 performance tuning and restart the race|使用原盘等级 5 的高性能车参数；切换后重新开始比赛
Abused on tracks for six years, the “Sport” still handles well and can roar out of corners faster than some bikes twice its size.|在赛道上折腾了六年，它依然好操控，出弯甚至比一些排量大一倍的车更快。
Other than admiring your reflection in the sparkling gas tank, don't expect to get much satisfaction out of this pussycat.|油箱亮得能照镜子。至于性能，这辆温吞的摩托恐怕给不了你多少惊喜。
This little two-stroker has smoked some bigger bikes in its time. Now it just smokes.|这辆小排量二冲程曾经甩开过不少大车。如今它只会冒烟了。
Quick Spanish-built two-stroke turns almost too fast. It has all the power of a leaf blower.|这辆西班牙二冲程转向快得过头，动力倒和吹叶机差不多。
This Frankenstein's Monster of the Rat Bike set, the Killer Rat is a composite of the remains of several wrecked cycles.|Killer Rat 像入门组的科学怪人，是用好几辆报废摩托拼起来的。
The Italian-made Vampiro combines blazing speed and sharp handling in a bike that devastates the competition.|意大利制造的 Vampiro 兼具高速与灵敏操控，足以甩开大多数对手。
The ZYX 750 is much smoother and more stable than any competitive 750 on the road.|ZYX 750 比同级对手更顺滑、更稳定。
Perhaps the best buy in the shop, the Aggressore is a superbly-balanced machine.|Aggressore 的各项性能十分均衡，可能是店里最划算的一款。
An extremely reliable heavyweight, the German-made DMG is a good mount for the Rasher who likes to brawl.|德国制造的 DMG 是辆可靠的重型车，适合喜欢贴身搏斗的车手。
Socket-popping acceleration and surgical flickability: one of the slickest bikes in the world.|加速凶猛，变向精准，是最灵活的摩托之一。
Middleweight on steroids, the Super Sport is Banzai's 1100 powerplant stuffed into a 750 chassis.|Banzai 把 1100cc 引擎塞进了 750cc 车架，造出这辆动力过剩的中量级摩托。
King of the Supers, the nitro Vipera is the most monstrous production bike ever to rule the road.|配备氮气的 Vipera 是超级组之王，也是一辆凶猛到极点的量产公路摩托。
Ultra-light 900 with nitrous muscle, the Assassino takes a steady hand to keep it aimed at the finish line.|这辆配备氮气的超轻 900cc 摩托，需要稳住双手才能直指终点。
Quick steering, nitro and an unforgiving frame make it hard to hold a line at speed.|转向快、带氮气，车架却很挑剔。高速时不容易稳住路线。
The nitro Kami ZYX is everything the Raven is, but its frame is more dynamic and provides a more stable ride than the 600.|带氮气的 Kami ZYX 拥有 Raven 的优点，车架更灵活，骑起来也比那辆 600cc 更稳定。
Silky|丝滑
Smooth|平顺
Respectable|不错
Sluggish|迟钝
Imperceptible|几乎感觉不到
Non-negotiable|上限难逾越
Crisp|利落
Moderate|中等
Sub-standard|低于平均
Superb|出色
A bad joke|像个玩笑
Another bad joke|又一个玩笑
Average|一般
Romping|强劲
Killer|惊人
Fluid|流畅
Racy|凌厉
Blurring|快得模糊
Slow and Steady|慢而稳
Hard|猛烈
Hara-kiri|近乎玩命
Predictable|易于掌控
Strong|有力
Competitive|有竞争力
Stable|稳定
Hair-raising|令人发毛
Fidgety|容易晃动
Socket-popping|凶猛
Blazing|飞快
Twitchy|过度敏感
Explosive|爆发式
Fast!|快！
Orgasmic|极其过瘾
Lethal|危险
Blinding|快到眩目
Touchy|敏感
Stomping|来势汹汹
Alien|快得不真实
Lightning|闪电般
Tissue-tearing|猛到撕扯
Daunting|令人胆怯
Tight-turning|转弯半径小
Tendon-wrenching|极其猛烈
Hairy|惊险
`.trim().split('\n').map(line=>line.split('|'));
const chinese=new Map(pairs),english=new Map(pairs.map(([en,zh])=>[zh,en]));

const fields=[
  ['Length: ','长度：'],['Height: ','身高：'],['Weight: ','体重：'],['Bike: ','摩托：'],
  ['Cash: ','现金：'],['Price: ','售价：'],['Cash+Trade: ','现金加折抵：'],
  ['HANDLING: ','操控：'],['ACCELERATION: ','加速：'],['TOP SPEED: ','极速：'],
  ['Axis ','轴 '],['Button ','按键 '],['Clear ','清除 '],
  ['Game failed to start: ','游戏启动失败：'],['Game assets failed to load: ','资源启动失败：'],
  ['Failed to load: ','读取失败：'],['Race music unavailable: ','比赛音乐暂不可用：'],
  ['Connected · ','已连接 · '],['Selected · ','已选择 · '],['Playing · ','正在播放 · '],
  ['Fine ','罚款 '],['Repair cost ','修车费 '],['Prize ','奖金 '],
];
function phrase(text,lang){
  const zh=lang==='zh-CN',dictionary=zh?chinese:english;
  if(dictionary.has(text))return dictionary.get(text);
  if(text.includes('\n'))return text.split('\n').map(line=>phrase(line,lang)).join('\n');
  if(text.includes(' · '))return text.split(' · ').map(part=>phrase(part,lang)).join(' · ');
  for(const [en,cn] of fields){
    const from=zh?en:cn;
    if(text.startsWith(from)){
      let tail=phrase(text.slice(from.length),lang);
      if(zh)tail=tail.replace(/(\d) miles$/,'$1 英里').replace(/(\d) lbs$/,'$1 磅');
      else tail=tail.replace(/(\d) 英里$/,'$1 miles').replace(/(\d) 磅$/,'$1 lbs');
      return (zh?cn:en)+tail;
    }
  }
  return zh?text.replace(/^Level (\d+)( \/ 5)?$/,(_,level,total)=>'等级 '+level+(total??''))
    .replace(/^Qualified (\d+) \/ 5$/,'已通过 $1 / 5')
    .replace(/^(\d+) HP\/(\d+) lbs$/,'$1 马力 / $2 磅')
    .replace(/^([\w /-]+) (key|gamepad)$/,(whole,action,type)=>chinese.has(action)?chinese.get(action)+(type==='key'?'按键':'手柄'):whole)
    :text.replace(/^等级 (\d+)( \/ 5)?$/,(_,level,total)=>'Level '+level+(total??''))
      .replace(/^已通过 (\d+) \/ 5$/,'Qualified $1 / 5')
      .replace(/^第 (\d+) 名$/,'Place $1')
      .replace(/^第 (\d+) 级通过$/,'Level $1 cleared')
      .replace(/^晋级第 (\d+) 级$/,'Advanced to level $1')
      .replace(/^赛道通过（(\d+\/5)）$/,'Course qualified ($1)')
      .replace(/^声音：(开|关)$/i,(_,on)=>'Sound: '+(on==='开'?'on':'off'))
      .replace(/^高性能车：(开|关)$/i,(_,on)=>'High-performance bike: '+(on==='开'?'on':'off'));
}

export function installGameLanguage(document,storage){
  const key='roadrash.web.language';
  let lang='zh-CN';
  try{if(storage()?.getItem(key)==='en')lang='en';}catch{}
  const toggle=document.getElementById('game-language');
  const dialogue=document.getElementById('schmooze-line');
  const textSources=new WeakMap(),attributeSources=new WeakMap();
  const localizedAttributes=['aria-label','title','alt'];
  const preserved='#game-language, #schmooze-line, #schmooze-name, #character-title, #rival-left, #rival-right, script, style, kbd';
  const translate=value=>value.replace(/^(\s*)([\s\S]*?)(\s*)$/u,(_,before,content,after)=>before+phrase(content,lang)+after);
  function updateDialogue(){
    const id=dialogue.getAttribute('data-schmooze-id');
    const original=schmoozeText(id);
    if(!original)return;
    const shown=lang==='zh-CN'?(schmoozeChinese[id]??original):original;
    if(dialogue.textContent!==shown)dialogue.textContent=shown;
  }
  function updateText(node){
    const value=node.data,previous=textSources.get(node);
    const original=previous?.shown===value?previous.original:value;
    const shown=translate(original);
    textSources.set(node,{original,shown});
    if(value!==shown)node.data=shown;
  }
  function updateAttributes(element){
    let stored=attributeSources.get(element);
    for(const name of localizedAttributes){
      const value=element.getAttribute(name);
      if(value==null)continue;
      if(!stored){stored=new Map();attributeSources.set(element,stored);}
      const previous=stored.get(name),original=previous?.shown===value?previous.original:value;
      const shown=translate(original);
      stored.set(name,{original,shown});
      if(value!==shown)element.setAttribute(name,shown);
    }
  }
  function localize(node){
    const element=node.nodeType===1?node:node.parentElement;
    if(!element||element.closest(preserved))return;
    if(node.nodeType===3){updateText(node);return;}
    if(node.nodeType!==1)return;
    updateAttributes(element);
    for(const child of element.childNodes)localize(child);
  }
  function render(){
    document.documentElement.lang=lang;
    document.title=document.body.dataset.pageTitle?phrase(document.body.dataset.pageTitle,lang):
      (lang==='zh-CN'?'暴力摩托 · 网页版':'Road Rash · Web Edition');
    toggle.textContent=lang==='zh-CN'?'English':'中文';
    toggle.setAttribute('aria-label',lang==='zh-CN'?'Switch to English':'切换到简体中文');
    localize(document.body);
    if(dialogue)updateDialogue();
  }
  render();
  toggle.onclick=()=>{
    lang=lang==='zh-CN'?'en':'zh-CN';
    try{storage()?.setItem(key,lang);}catch{}
    render();
  };
  // Observe the menu and occasional UI changes, not the HUD's per-frame writes.
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='childList')for(const child of record.addedNodes)localize(child);
      else if(record.type==='characterData')localize(record.target);
      else if(!record.target.closest(preserved))updateAttributes(record.target);
    }
  });
  const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:localizedAttributes};
  for(const element of document.querySelectorAll('#front,#paused,.toolbar,.section-head,.touch-controls,#error,#engine-status,.pc-visual-tools,.bike-studio')){
    observer.observe(element,options);
  }
  if(dialogue){
    const dialogueObserver=new MutationObserver(updateDialogue);
    dialogueObserver.observe(dialogue,{attributes:true,attributeFilter:['data-schmooze-id']});
  }
  const movieObserver=new MutationObserver(records=>{
    for(const record of records)for(const child of record.addedNodes){
      if(child.nodeType===1&&child.classList.contains('pc-movie')){localize(child);observer.observe(child,options);}
    }
  });
  movieObserver.observe(document.body,{childList:true});
}
