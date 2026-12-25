# 大世界 · dashijie

面向浏览器的 3D 开放世界游戏，目标是让玩家打开网页就能进入一个画面细致、可连续探索的世界。当前处于设计阶段，已有五个角色模型和十件带使用动画的道具，均可独立预览，尚无可运行的游戏版本。

[![风屿小队的五个原创角色](assets/characters/lineup.jpg)](docs/character/CATALOG.md)

[离线角色展厅](assets/characters/gallery.html) · [角色档案和 GLB 文件](docs/character/CATALOG.md) · [动画与接入说明](docs/character/ANIMATION.md)

在 GitHub 打开展厅文件，选择 **Download raw file** 保存到设备，再用支持 WebGL 2 的浏览器打开。展厅已内嵌五个角色，可以切换、旋转、缩放和播放动作。

[十件道具与接入说明](props/README.md) · [50 秒有声演示](props/props-use.mp4) · [离线 3D 图鉴](props/props-use.html)（下载后用浏览器打开）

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

当前没有游戏主程序的安装、启动或测试命令。道具图鉴的构建和验证步骤见[道具说明](props/README.md)。
