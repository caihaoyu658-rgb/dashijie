# 哆啦A梦 · 经典道具第一辑

![10 件道具总览](overview.png)

## 使用动画

[动作清单](actions.json) 与 [模型清单](catalog.json) 使用相同的 `id`。[50 秒有声合集](props-use.mp4) 展示全部十件道具。下载[离线 3D 图鉴](props-use.html)后用浏览器打开，可以拖动进度、暂停、旋转视角和连播。图鉴和 GLB 本身不含音轨。如需单独播放或剪辑，可打开 [videos/](videos/) 下各自的 5 秒有声 MP4。

每件道具有独立的 `animations/<id>.glb`、`sounds/<id>.wav` 和可编辑的 Blender 时间线。动画文件已包含道具，无需重复加载静态模型。打开 GLB 后播放唯一的 `Use` 动作，时长 5 秒，采样率为每秒 30 帧。音效为 48 kHz 立体声 WAV，与动作从零秒同步开始。下载包中各动作的 Blender 工程放在 `edits/` 下，帧 0 对应初始姿态，帧 150 对应 5 秒。

| 道具 | 使用过程 | 对接时点（秒） |
|---|---|---|
| [任意门](animations/anywhere_door.glb) | 开门看见海岛，纸飞机穿过门框，门扇合上 | `open` 0.28，`cross` 1.60，`latch` 4.68 |
| [竹蜻蜓](animations/bamboo_copter.glb) | 桨叶加速、上升、转弯、落地停转 | `lift` 0.78，`land` 4.08 |
| [时光机](animations/time_machine.glb) | 亮灯升空，飞进时空隧道再返回 | `warp` 1.69，`vanish` 2.62，`return` 2.97 |
| [缩小灯](animations/small_light.glb) | 打开灯，光束照到苹果，苹果逐渐缩小 | `beam` 1.13，`shrink` 1.82，`off` 4.17 |
| [空气炮](animations/air_cannon.glb) | 瞄准、蓄力、发射，气浪击散积木 | `shoot` 1.90，`hit` 2.36 |
| [记忆面包](animations/memory_bread.glb) | 按在算式上，分三口吃完，答案浮现 | `press` 0.78，`bite` 2.10，`learn` 3.21 |
| [翻译魔芋](animations/translation_konjac.glb) | 吃下魔芋，HELLO 气泡变成「你好」 | `bite` 1.18，`translate` 2.91 |
| [时光包袱巾](animations/time_cloth.glb) | 布面聚拢盖住幼苗，掀开后向日葵绽放 | `cover` 1.85，`reveal` 3.30，`bloom` 3.78 |
| [穿透环](animations/pass_hoop.glb) | 贴到墙上打开通道，彩球穿墙后弹落 | `attach` 1.17，`cross` 2.51，`bounce` 2.94 |
| [如果电话亭](animations/what_if_booth.glb) | 开门、提起听筒、拨号，场景出现星球，挂回听筒 | `lift` 0.80，`transform` 2.54，`hangup` 4.10 |

### 给地图与人物的接入说明

- 将 `Action_<id>` 整体放到场景中。道具本体节点以 `id` 命名，`Demo` 包括演示环境、示例目标及部分特效。对接地图时可按需替换这些内容。对接手持动作时应沿用 `Grip`，避免人物动画和道具动画同时驱动同一位移。
- 每个 GLB 在 `animations[0].extras.events` 中记录与 `actions.json` 相同的时间点。游戏可在播放时间跨过某一时点时执行一次对应操作。若引擎忽略 extras，可直接读取清单。请保留形态键及透明材质，以便还原布面的收拢和灯光。
- 本包用苹果、积木、彩球等示例对象呈现作用结果。画面按关键帧播放，不包含角色骨骼动作、碰撞判定、传送逻辑或对实际地图物体的修改。
- 结束时保留末帧即可查看结果。需要复用时将播放头拨回零秒。部分动画的道具在结尾会被吃掉或收起。

## 选择文件

- 地图和人物直接加载 `models/` 下的单件 GLB。网格、材质、贴图和已有动画均在文件内，无需外部资源或 Draco 解码器。
- 物品栏使用 `icons/` 下同名的透明 PNG，分辨率为 1024 × 1024。图标按画面单独取景，不能拿来比较实物大小。
- `catalog.json` 提供中文名、相对路径、静止尺寸、挂点初始位置、预览视角和动画信息。可通过 `id` 找到同名的模型根节点。
- 用 Blender 打开 `props.blend` 可编辑零件。每件道具占一个集合，四张纹理均已打包。第 0 帧为初始状态，第 27 帧两扇门完全打开。选中小物件后按数字键盘的句点键可聚焦。

## 接入坐标

GLB 使用米制、右手坐标系，+Y 向上，+Z 朝正面。原点位于底部基准面，竹蜻蜓以吸盘底心为原点。尺寸按场景使用估算，待地图和人物确定身高后等比调整。Blender 源文件使用 +Z 向上、−Y 朝前，导出时自动换轴。

`size_m` 是静止时包含把手等部件的宽、高、深。放置带门的模型时，请为开门一侧额外预留约 1 米。坐标数组均按 GLB 的 X、Y、Z 排列。`nodes` 给出挂点相对于根节点的初始坐标，播放动画时应读取节点的实时变换。`view` 是从模型中心指向相机的方向，使用时先归一化。

| 道具 | 文件 | 用法 |
|---|---|---|
| 任意门 | [anywhere_door.glb](models/anywhere_door.glb) | 门框固定。`DoorHinge` 驱动门扇，`KnobGrip` 跟随把手，`Portal` 在门洞中心。 |
| 竹蜻蜓 | [bamboo_copter.glb](models/bamboo_copter.glb) | 将根节点挂在头顶，`Rotor` 控制桨叶。 |
| 时光机 | [time_machine.glb](models/time_machine.glb) | 乘员臀部对齐 `Seat`，面朝 +Z。`Lamp` 是探照灯出光位置。 |
| 缩小灯 | [small_light.glb](models/small_light.glb) | 通过 `Grip` 对齐手部，从 `Muzzle` 沿局部 +Z 发出光束。 |
| 空气炮 | [air_cannon.glb](models/air_cannon.glb) | `Grip` 在后端筒内，`Muzzle` 在前端中心，发射方向为局部 +Z。 |
| 记忆面包 | [memory_bread.glb](models/memory_bread.glb) | 带四行乘法算式的一面朝上，`Grip` 靠近下边缘。 |
| 翻译魔芋 | [translation_konjac.glb](models/translation_konjac.glb) | `Grip` 靠近魔芋中心。 |
| 时光包袱巾 | [time_cloth.glb](models/time_cloth.glb) | `WrapCenter` 是布面中心。红蓝双面有独立图案，布褶为静态造型。 |
| 穿透环 | [pass_hoop.glb](models/pass_hoop.glb) | `WallContact` 对齐墙面，`Portal` 为圆心，内径约 0.898 米。 |
| 如果电话亭 | [what_if_booth.glb](models/what_if_booth.glb) | `DoorHinge` 控制玻璃门，`Receiver` 控制听筒。电话线固定在机身上。 |

### 动画和挂点

任意门与电话亭均含 0.9 秒的 `Open` 动画。正放开门，保留末帧即可保持开启，倒放关门。竹蜻蜓的 `Spin` 动画每 0.4 秒转一圈，可循环播放。

手持物件可在手骨下增加一个空节点，把模型放到该节点下，再将模型相对位置设为 `Grip` 坐标的相反数。通过空节点旋转来调整握姿。模型中未设置碰撞体、传送、飞行、缩放等游戏逻辑。

## 重新生成动作

在本目录运行下方命令可同时重新生成动画 GLB、时间清单和单件 Blender 时间线。省略 `BLEND_OUT` 环境变量可以只生成 GLB 和清单。

```sh
BLEND_OUT=edits blender -b --factory-startup --python-exit-code 1 -P source/build_motion.py
```

`viewer/` 包含离线图鉴源码。使用 Node.js 22 或 24、npm 和 ImageMagick 的 `convert` 命令，在该目录执行 `npm install` 后运行 `npm run build`。构建会检查 10 个文件的 glTF 规范、动画名、时长及逐帧画面范围，再将模型、代码与缩略图内嵌到 `props-use.html`。

## 重新生成静态模型

已用 Blender 4.3.2 和 Inkscape 1.4 构建。Inkscape 命令用于生成食物和布面的纹理。进入本目录后运行下列命令，生成文件默认覆盖同名输出，可用环境变量 `PROP_OUT` 指定其他目录。

```sh
blender -b --factory-startup --python-exit-code 1 -P source/build.py
blender -b --factory-startup --python-exit-code 1 -P source/scene.py
```

仅更新选中的模型和图标时可在第一条命令末尾添加 `-- anywhere_door bamboo_copter`。单独导出不会更新总清单。如只需重建全部模型和清单，设置环境变量 `SKIP_RENDER=1` 即可。脚本从建模参数重建资产，不读取手工编辑过的 Blender 文件。

## 造型参考

这组模型根据动画、漫画和周边的常见造型手工重建。参考了[任意门模型](https://mirai-dora-world-online.com/item/30007610.html)、[时光机模型](https://www.toy-people.com/?p=40173)、[时光包袱巾配色](https://tenyo.store/products/timefuroshiki)和[记忆面包图案](https://perfectworld.shop/?pid=186990589)。各版本配色和比例存在差异。
