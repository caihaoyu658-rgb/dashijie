# 大世界 · dashijie

面向浏览器的 3D 开放世界游戏，目标是让玩家打开网页就能进入一个画面细致、可连续探索的世界。开放世界玩法处于设计阶段。目前可以预览五个角色和十件带使用动画的道具，也可以独立运行[筑境建造工坊](docs/building/README.md)、[月见台 3D 地图](maps/tsukimidai/README.md)和[星澜城夜景地图](maps/lunavia/README.md)。

[![风屿小队的五个原创角色](assets/characters/lineup.jpg)](docs/character/CATALOG.md)

[离线角色展厅](assets/characters/gallery.html) · [角色档案和 GLB 文件](docs/character/CATALOG.md) · [动画与接入说明](docs/character/ANIMATION.md)

在 GitHub 打开展厅文件，选择 **Download raw file** 保存到设备，再用支持 WebGL 2 的浏览器打开。展厅已内嵌五个角色，可以切换、旋转、缩放和播放动作。

[十件道具与接入说明](props/README.md) · [50 秒有声演示](props/props-use.mp4) · [离线 3D 图鉴](props/props-use.html)（下载后用浏览器打开）

[筑境建造工坊离线版](building/zhujing.html) · [操作指南](docs/building/README.md)（选择 **Download raw file** 后用浏览器打开）

[月见台漫步离线版](maps/tsukimidai/index.html) · [实机画面与操作说明](maps/tsukimidai/README.md)（选择 **Download raw file** 后用浏览器打开）

[星澜城离线版](maps/lunavia/Lunavia.html) · [实机画面与漫游说明](maps/lunavia/README.md)（选择 **Download raw file** 后用浏览器打开）

## 从这里开始

- **接着上次的工作**　先读 [当前进度](docs/PROGRESS.md)，再看 [开发路线](docs/ROADMAP.md) 中对应阶段的验收条件。
- **讨论游戏体验**　从 [游戏设计](docs/GAME_DESIGN.md) 里的第一段试玩路线开始。
- **设计角色**　查看 [角色文档](docs/character/README.md)，了解角色设定、模型动画与地图联调要求。
- **准备开发**　阅读 [协作规范](AGENTS.md)、[技术架构](docs/ARCHITECTURE.md) 和 [决策记录](docs/DECISIONS.md)。
- **联调与排错**　查看 [通信协议](docs/API.md) 和 [问题记录](docs/BUGS.md)。

## 如何在新会话中继续

可以直接发送这段话：

> 阅读 AGENTS.md 和 docs/PROGRESS.md，检查当前分支及最近提交。概括已经完成的内容、下一步和仍需我决定的问题。本轮只讨论方案。

## 运行与验证

筑境工坊使用 Node.js 22.12 或更高版本，浏览器需支持 WebGL 2。请从仓库根目录运行以下命令。

```sh
npm ci
npm run build
```

用浏览器打开生成的 `dist/index.html`，从右上角「蓝图库」选择示例或新建空白场地。详见[操作指南与搭塔步骤](docs/building/README.md)。

- `npm test` 检查蓝图、吸附、成排复制和工程文件。
- `npm run test:ui` 重新构建并执行 Chromium 界面测试。默认使用 `/usr/bin/chromium`，其他路径请设置 `CHROME_BIN`。

当前没有游戏主程序的安装、启动或测试命令。道具图鉴的构建和验证步骤见[道具说明](props/README.md)。
