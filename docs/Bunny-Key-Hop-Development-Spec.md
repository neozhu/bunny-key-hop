# Bunny Key Hop — Development Specification

> **Type. Hop. Collect Carrots!**  
> 兔兔字母大冒险：敲对字母，快乐跳跃，收集胡萝卜。

| 项目 | 内容 |
|---|---|
| Project name | Bunny Key Hop |
| Repository | `bunny-key-hop` |
| Game designer | Judy |
| Version | v0.1 — MVP |
| Genre | 2D Side-scrolling Typing Adventure |
| Target platform | Desktop web browsers |
| Document status | Draft for review |

## 1. 项目愿景

玩家控制一只可爱的小兔子穿越森林和草地。前方路上有障碍物，空中漂浮着胡萝卜。玩家需要观察物体上显示的英文字母，并在合适的时机按下对应的键，帮助小兔子跳过障碍或收集胡萝卜。

把键盘练习融入轻松的冒险过程，鼓励朱迪参与角色设计、关卡设计、测试和持续改进。游戏采用原创角色、场景、关卡、音效和视觉风格，不复制现有游戏的素材或关卡。

### 1.1 MVP 目标

- 以有趣、低压力的方式练习识别和输入 A–Z。
- 在主流桌面浏览器中直接运行，无需登录、服务器或安装。
- 提供完整的开始游戏、关卡挑战、结果展示及重新游玩的流程。
- 让关卡和难度由配置驱动，后续可以轻松扩展。

## 2. 核心玩法

### 2.1 游戏循环

1. 玩家点击 Start Game，进入第一关。
2. 小兔子自动向右奔跑，摄像机跟随角色，场景平滑滚动。
3. 前方出现障碍物或悬空胡萝卜，上方显示清晰的英文字母。
4. 当物体进入挑战区，字母标签高亮，提示玩家现在可以输入。
5. 玩家按下正确的字母，小兔子自动完成跳跃或收集动作。
6. 玩家避开障碍、获得积分与胡萝卜，直到到达终点。
7. 游戏展示本关成绩；可以重玩或进入下一关。

### 2.2 物体及行为

| 类型 | 示例 | 正确输入 | 未输入或输入错误 |
|---|---|---|---|
| 障碍物 | 小石头、小木桩、浅坑 | 触发跳跃，安全越过障碍，+10 分 | 错误键仅提示；若直到障碍到达判定点仍未正确输入，损失 1 颗爱心 |
| 奖励 | 漂浮的胡萝卜 | 自动跳起并收集胡萝卜，+20 分、胡萝卜数量 +1 | 错过则不计分，不损失爱心 |
| 终点 | 兔兔小屋或花园门 | 自动进入关卡结算 | 不适用 |

示例：屏幕前方出现标有 **A** 的小石头，接着出现标有 **B** 的胡萝卜。玩家先等 A 标签高亮并按 A 跳过石头，再等 B 高亮并按 B 收集胡萝卜。

### 2.3 输入规则

- 每个挑战物体具有且仅具有一个字母标签（A–Z）。
- 标签统一显示大写；输入接受对应大小写，不要求 Shift，不受 Caps Lock 影响。
- 只响应当前已激活的一个挑战，不提前消费下一物体的字母。
- 正确输入只触发一次动作；重复键（`KeyboardEvent.repeat`）忽略。
- 错误字母提供轻量视觉反馈，不立即扣血；空格键、方向键及非字母键不触发跳跃。
- Pause 使用 Esc；暂停游戏后停止世界推进及判定。
- 游戏失去焦点或页面进入后台时自动暂停；恢复时由玩家主动继续。
- 桌面端建议以实体 QWERTY 键盘为默认，匹配 `event.key` 的英文字母，并忽略 Ctrl、Alt、Meta 等组合键。其他键盘布局可在后续版本支持。

### 2.4 挑战状态机

```text
Upcoming -> Active -> Success -> Resolved
                   -> Missed  -> Resolved
```

- Upcoming：物体可见但未进入可输入范围。
- Active：进入可输入范围，突出显示字母。
- Success：正确输入，锁定挑战，播放对应动作，按规则发放奖励。
- Missed：达到最迟输入判定点仍未成功，按类型处理后继续。
- Resolved：挑战已结算，不再接收键盘输入或重复结算。

碰撞检测只对障碍物生效，成功跳跃必须清除障碍物的碰撞判定风险；失败时每个障碍最多扣一颗爱心。为保证玩法公平，建议以显式挑战状态决定成功/失败，动画和物理只是表现层，且必须在测试中验证视觉与判定一致。

## 3. 关卡与难度设计

MVP 采用三个固定关卡，固定物体间隔与字母序列，便于调试和重复练习。

| 关卡 | 场景 | 字母范围 | 障碍 / 胡萝卜 | 基准速度 | 输入提前时间 |
|---|---|---|---|---:|---:|
| 1 | Sunny Meadow 阳光草地 | A–F | 6 / 6 | 130 px/s | 2.5 s |
| 2 | Whispering Forest 森林小路 | A–M | 8 / 8 | 155 px/s | 2.0 s |
| 3 | Carrot Garden 胡萝卜花园 | A–Z | 10 / 10 | 180 px/s | 1.7 s |

以上为初始平衡参数，并非最终难度；以朱迪试玩反馈调整。

- 开局 3 颗爱心。每关开始时重置爱心、分数、胡萝卜计数和统计。
- 爱心耗尽时结束本关，但绝不过度惩罚玩家，也不使用负面评价。
- 到达终点且爱心大于 0 即通过关卡；收集胡萝卜为可选奖励。
- 本关满分 = 障碍数 × 10 + 胡萝卜数 × 20。
- 星级：通过且达到满分的 50% 为 2 星，达到 80% 为 3 星，否则 1 星；失败不授星。
- 准确率 = 正确字母输入数 / 有效挑战窗口内的全部字母输入数 × 100%；无有效输入时显示 “—”。
- 不设计需要同时按多个键的关卡。挑战区不能重叠；下一个挑战必须等前一个动作完成后才能激活。

### 3.1 建议的关卡配置

```ts
type ChallengeType = "obstacle" | "carrot";
type Challenge = {
  id: string;
  type: ChallengeType;
  letter: string;  // A-Z
  x: number;      // World position
  variant: string;
};

type LevelConfig = {
  id: number;
  name: string;
  theme: string;
  speed: number;
  inputWindowMs: number;
  length: number;
  challenges: Challenge[];
};
```

关卡初始化时校验字母、唯一 ID、位置递增、终点位置、挑战类型及间隔。相邻挑战间距需要足以覆盖输入窗口和动作时间，使玩家能在上一个动作结束后获得下一次完整输入机会。无效配置应在开发环境中尽早报错。

## 4. 视觉与交互设计

### 4.1 美术方向

- 原创卡通风格：圆润、柔和、明亮、温暖。
- 主角：一只具有辨识度的原创小兔子；朱迪可自己选择名字、耳朵造型、颜色和表情。
- 背景：草地、树木、云朵、花朵，使用 2–3 层视差滚动。
- 胡萝卜：橙色主体、绿色叶子，轻微上下浮动，收集时出现简洁星星动画。
- 障碍：鹅卵石、木桩、浅坑等适合儿童的物体。
- 字母标签：大字号、对比度清晰、不可被角色或背景遮挡。
- 音乐与音效：轻快的原创或授权素材；提供静音按钮，避免突然响亮、刺耳的声音。

### 4.2 界面

**Home Screen**

- Bunny Key Hop logo
- Start Game
- How to Play
- Sound On/Off

**Game Screen**

```text
+-------------------------------------------------------+
| ♥ ♥ ♥      Carrots: 3      Score: 80          Pause   |
|                                                       |
|                           [ B ]                       |
|                             🥕                        |
|                                                       |
|              [ A ]                                    |
|     🐇         Rock                                   |
|=======================================================|
+-------------------------------------------------------+
```

- 左上：剩余爱心；中部：胡萝卜与分数；右上：暂停按钮。
- 屏幕内仅突出一个当前挑战字母；未激活标签采用低强调显示。
- 第一关开始时出现简短教学：看字母、等高亮、按对应键。
- 正确输入使用绿色高亮及柔和音效，错误输入使用简短提示，不能仅靠颜色表达反馈。
- 输入提示、菜单及结算使用英文为 MVP 默认；预留独立字符串文件，可增加中文。

**Result Screen**

- Level Complete! / Let's Try Again!
- Collected Carrots
- Score / Best Score
- Typing Accuracy
- 星级
- Replay Level / Next Level（通过且有下一关时）/ Home

## 5. 技术方案

### 5.1 推荐技术栈

| 组件 | 技术 |
|---|---|
| Runtime | HTML5 / Web Browser |
| Game framework | Phaser 3 |
| Language | TypeScript |
| Build tool | Vite |
| Test | Vitest；关键流程可选 Playwright |
| Storage | localStorage |
| Deployment | GitHub Pages 或其他静态网站托管 |

选择 Phaser 3 是因为横版游戏需要游戏循环、动画、输入、摄像机和碰撞等基础能力，使用成熟的 2D 游戏框架比自行搭建 Canvas 引擎更适合。MVP 无后端服务、数据库、账号体系、触屏控制或在线排行榜。

### 5.2 Repository 结构

```text
bunny-key-hop/
├── public/
│   └── assets/
│       ├── characters/
│       ├── backgrounds/
│       ├── obstacles/
│       ├── rewards/
│       └── audio/
├── src/
│   ├── main.ts
│   ├── game/
│   │   ├── scenes/
│   │   │   ├── BootScene.ts
│   │   │   ├── MenuScene.ts
│   │   │   ├── GameScene.ts
│   │   │   └── ResultScene.ts
│   │   ├── entities/
│   │   │   ├── Bunny.ts
│   │   │   └── ChallengeObject.ts
│   │   ├── systems/
│   │   │   ├── ChallengeSystem.ts
│   │   │   ├── InputSystem.ts
│   │   │   ├── ScoringSystem.ts
│   │   │   └── ProgressStorage.ts
│   │   └── levels/
│   │       ├── types.ts
│   │       ├── level01.ts
│   │       ├── level02.ts
│   │       └── level03.ts
│   └── i18n/
│       └── en.ts
├── tests/
├── docs/
│   └── development-spec.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── .gitignore
```

### 5.3 系统职责与约束

| 模块 | 职责 |
|---|---|
| GameScene | 管理游戏循环、镜头、角色和关卡生命周期 |
| ChallengeSystem | 激活/结算唯一当前挑战；不直接负责键盘 DOM 事件 |
| InputSystem | 规范化字母输入、忽略重复键、处理暂停/焦点状态 |
| Bunny | 管理奔跑、跳跃、受击、胜利等动画状态 |
| ScoringSystem | 管理单关分数、胡萝卜、爱心与输入统计 |
| ProgressStorage | 保存设置、最佳成绩和已解锁关卡；校验并容错读取本地数据 |

- 默认逻辑分辨率：960×540；等比缩放并居中显示。
- 使用 frame delta 驱动移动和计时，不依赖帧数，暂停时冻结全部游戏时间。
- 输入监听器在场景退出或销毁时正确解绑，避免重玩后重复触发。
- 游戏状态与渲染逻辑适当分离，使得字母比较、挑战结算和计分可独立单元测试。
- 资产加载失败应提供明确的重试或回到首页入口，而不是空白画面。
- 存储键建议为 `bunny-key-hop:progress:v1`；本地数据损坏时回退默认值，禁用存储时游戏仍可游玩。
- 不采集儿童姓名、账号、按键历史或任何个人数据；所有成绩仅保存在当前浏览器。
- 使用 GitHub Pages 时按实际仓库部署路径配置 Vite base，避免资源 404。
- 所有第三方图片、字体和音频素材必须有适当许可；仓库应记录资产来源和许可证。项目代码许可证待朱迪与监护人决定。

### 5.4 建议游戏状态

```text
Boot -> Menu -> Tutorial -> Playing
Playing -> Paused -> Playing (Resume)
Paused -> Menu (Home)
Playing -> LevelComplete -> Result
Playing -> GameOver -> Result
Result -> Playing (Replay / Next Level) or Menu (Home)
```

其中 LevelComplete 与 GameOver 为互斥的终局状态；Paused 恢复时回到 Playing。每次重玩时重新创建关卡会话状态，不复用上一关的动态对象。

## 6. 开发里程碑

| Milestone | 交付内容 | 完成标准 |
|---|---|---|
| M1 — First Hop | 一个原创兔兔占位角色、地面、单个字母障碍 | 正确字母触发跳跃，错误字母不能触发 |
| M2 — Carrot Collection | 胡萝卜奖励、连续挑战、计分、爱心 | 所有成功与失败均正确结算且无重复计分 |
| M3 — Complete Game Loop | 开始、暂停、结束、重玩和第一关 | 可以从首页完整游玩并看到结果 |
| M4 — Three Levels | 三关、逐步增加难度、星级、本地进度 | 通过前一关解锁下一关 |
| M5 — Polish & Release | 原创美术、音效、测试、GitHub Pages | 桌面浏览器可稳定游玩，README 可指导本地运行 |

建议开发顺序：先完成 **M1** 可玩的最小原型，让朱迪亲自试玩决定字母显示、跳跃节奏与障碍造型后，再继续制作美术和扩展关卡。

## 7. MVP Acceptance Criteria

| ID | 验收条件 |
|---|---|
| AC-01 | 点击 Start Game 后兔兔自动奔跑并显示当前挑战 |
| AC-02 | 在有效窗口按正确字母时只触发一次成功动作 |
| AC-03 | 错误字母、非字母和长按产生的重复输入不会触发正确动作 |
| AC-04 | 未成功处理障碍物时只损失 1 颗爱心 |
| AC-05 | 成功收集胡萝卜时增加 1 个胡萝卜和 20 分；错过时不扣爱心 |
| AC-06 | 不会同时存在两个激活挑战；下一挑战有完整输入机会 |
| AC-07 | 爱心耗尽或抵达终点时，游戏只结算一次并显示准确成绩 |
| AC-08 | 暂停与后台切换不会造成游戏时间推进、扣血或自动结束 |
| AC-09 | 连续重玩无重复 keyboard listeners、计分或碰撞事件 |
| AC-10 | 本地成绩与设置正确恢复；清除或损坏存储不会阻止游戏运行 |
| AC-11 | 完成关卡解锁下一关，失败不解锁；最终关通关返回结果 |
| AC-12 | Chrome、Edge、Firefox 桌面端在 960×540 及较大窗口下可玩 |
| AC-13 | 至少一轮由朱迪完成的试玩测试，调整过难或辨认不清的挑战 |

## 8. 后续扩展（不属于 MVP）

- Bunny customization：兔兔帽子、围巾、颜色等，使用收集的胡萝卜解锁。
- 更多冒险地图：雪地、蘑菇森林、星空花园。
- Practice Mode：无爱心损失的字母专项练习。
- Word Mode：用简单单词代替单个字母。
- Level Editor：朱迪可自己放置障碍、胡萝卜和字母，设计关卡。
- 适配其他键盘布局、移动端输入及更多语言。
- 离线游戏模式及可选 PWA 支持。

## 9. GitHub 信息

**Name:** Bunny Key Hop

**Repository:** `bunny-key-hop`

**Description:** A cute 2D typing adventure game where a little bunny jumps over obstacles and collects carrots by typing the correct letters.

**Topics:** `typing-game`, `educational-game`, `2d-game`, `kids-game`, `phaser`

**Tagline:** Type. Hop. Collect Carrots!

## 10. 与 Judy 确认的创意决策

- 小兔子的名字、颜色、性格与标志性配饰。
- 喜欢哪些障碍物和地图主题？
- 更喜欢轻松散步还是稍快的奔跑节奏？
- 胡萝卜除了积分，未来是否可以兑换兔兔装饰？

这些由朱迪最终决定。本文的自动前进、3 颗爱心、三个固定关卡、初始速度、积分与星级、Phaser 技术栈等，均是为可实施的 MVP 提出的初始方案，可根据试玩反馈迭代。

---

*Designed with Judy. Built for little adventures and big discoveries.*
