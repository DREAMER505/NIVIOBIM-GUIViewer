# NIVIOBIM-GUIViewer

## 1. 项目概述

NIVIOBIM-GUIViewer 是一个基于 WebGL 技术的专业 BIM 轻量化图形平台 GUI 查看器。该平台提供高效的三维建筑信息模型可视化解决方案，支持 BIM 模型的快速加载、渲染和交互操作，广泛应用于建筑行业的数字化展示和协作。

![NIVIOBIM轻量化图形引擎](./public/images/example.png)

**技术栈**:  
ES6 + Webpack + Three.js + NIVIOBIM-GraphicsEngine-SDK + NIVIOBIM-GraphicsEngineUI-SDK

## 2. 功能特性

### 2.1 核心功能

- 🎯 **BIM模型加载**: 支持 GLB 和 NIVIO 格式模型文件
- 🖱️ **交互操作**: 模型选择、旋转、缩放、平移
- 🎨 **可视化渲染**: 高质量的三维模型渲染
- 🔧 **工具栏**: 丰富的操作工具集合

### 2.2 插件系统

> 默认启用：立方体视图、漫游；其余插件均在运行时按需加载/启用（见 `GUIViewer.PLUGINS`）。

- **立方体视图**（默认启用）: 3D 导航立方体
- **虚拟场景**: 天空盒环境
- **剖切模块**: 模型剖切功能
- **图模映射**: CAD 图纸与模型映射
- **测量工具**: 距离、角度测量
- **模型树**: 层级结构展示
- **漫游功能**（默认启用）: 第一人称视角漫游



### 2.3 性能优化

- ⚡ **懒加载**: 插件包通过运行时动态 `import()`（`window.loadPluginPackage`）按需加载，减少初始体积
- 🔄 **外部依赖**: SDK 以外部 ESM 方式引入，并经 CopyWebpackPlugin 复制到产物，提升缓存复用率
- 🛠️ **构建优化**: 生产模式 Terser 压缩、CSS 单独提取压缩（注：当前 `splitChunks`/`runtimeChunk` 已关闭，不做构建期代码分割）



## 3. 快速开始



### 3.1 环境要求

- Node.js ≥ 18.12（推荐 20 / 22 LTS）
- npm ≥ 9



### 3.2 安装步骤

1. **克隆项目**
  ```bash
   git clone <repository-url>
   cd GUIViewer
  ```
2. **初始化子模块**
  ```bash
   git submodule update --init
  ```
3. **安装依赖**
  ```bash
   npm install
  ```
4. **开发模式运行**
  ```bash
   npm start
  ```
  - 在线（SaaS）模式：访问 `http://localhost:8082/index.html?viewId=<模型ID>`
  - 本地模式：访问 `http://localhost:8082/local.html`，将本地 `.nivio` / `.glb` 文件拖入窗口加载
  - 说明：主入口 `index.html` 依赖 URL 中的 `viewId` 参数，缺失时会提示“模型不存在!”并中止；开发服务器默认打开的根路径若无 `viewId`，将不会自动加载模型。
5. **生产构建**
  ```bash
   npm run build
  ```



### 3.3 基本使用

```javascript
import GUIViewer from './src/GUIViewer.js';

const domElem = document.getElementById('App');
// SaaS 模式：viewId 为模型标识；本地模式可传入占位名称
const modelName = new URL(location.href).searchParams.get('viewId');

// 构造参数顺序：(modelName, container)
const config = new GUIViewer.Config(modelName, domElem);
config.setStaticPath('./public/models/');
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/';
// 本地模式：config.currentLoadType = GUIViewer.Config.LoadType.Local;（默认 SaaS）

// 初始化查看器
GUIViewer.Initializer(config, (guiViewer) => {
    window.guiViewer = guiViewer;
    // 注意：模型加载完成后会自动调用 guiViewer.init()，无需手动调用
}, (error) => {
    console.error('Failed to initialize viewer:', error);
});
```



## 4. 项目结构

```text
GUIViewer/
├── src/                    # 源代码目录
│   ├── GUIViewer.js        # 主查看器类
│   └── init/               # 初始化模块
│       ├── ToolbarInit.module.js                  # 工具栏初始化
│       ├── SelectionAndModelProperty.module.js    # 选择与属性
│       └── ModelTreeAndModelProperty.module.js    # 模型树
├── vendor/                 # 第三方SDK
│   ├── NIVIOBIM-GraphicsEngine-SDK/               # 图形引擎SDK（子模块）
│   └── NIVIOBIM-GraphicsEngineUI-SDK/             # UI界面SDK（子模块）
├── sdk/                    # GUIViewer发布产物（独立子仓库，构建直接写入此目录）
├── public/                 # 静态资源
│   ├── images/             # 图片资源
│   │   ├── ground/         # 地面纹理
│   │   └── skyboxs/        # 天空盒纹理
│   └── models/             # 模型文件
├── webpack.config.js       # Webpack配置
├── index.html              # 主页面
├── local.html              # 本地模式页面
├── index.js                # 主入口文件
├── local.js                # 本地模式入口文件
├── app.css                 # 样式文件
└── package.json            # 项目配置
```



## 5. 开发指南



### 5.1 自定义配置

```javascript
// 构造参数顺序：(modelName, container)
const config = new GUIViewer.Config(modelName, document.getElementById('container'));
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/'; // SDK 路径配置（默认 ./vendor/）
config.setStaticPath('./public/models/'); // 静态资源路径（写入 STAIC_PATH）
config.currentLoadType = GUIViewer.Config.LoadType.Local; // 默认 SaaS，此处切换为本地模式
// 更多配置选项请参考 API 文档
```



## 6. Webpack 配置特点

本项目使用高度优化的 Webpack 配置。

### 6.1 多入口配置

- `index.js` - 主应用入口
- `local.js` - 本地模式入口



### 6.2 开发服务器

- 端口: 8082
- 热重载支持
- 自动打开浏览器



### 6.3 构建优化

- 生产模式自动压缩和优化
- CSS 单独提取和压缩
- 静态资源自动复制到 sdk 目录
- 开发模式热重载

> 生产构建直接更新 `sdk/` 子仓库中的发布文件，并在清理旧产物时保留其 Git 元数据和 README。`dist/` 不再是当前构建输出目录。



## 7. 常见问题（FAQ）



### 7.1 运行问题

**Q: 模型加载失败**  
A: 检查模型文件路径和格式，确保支持 GLB 或 NIVIO 格式。

**Q: 页面空白**  
A: 检查浏览器控制台错误信息，确认所有依赖正确加载。

**Q: 开发服务器无法启动**  
A: 确保端口 8082 未被占用，检查 Node.js 版本是否符合要求（≥ 18.12）。

### 7.2 性能问题

**Q: 页面加载缓慢**  
A: 使用生产构建，启用 gzip 压缩，利用 CDN 加速。

## 8. 研发详细附录（开发指导）

本附录面向研发、实施和维护人员，作为主文档的工程化补充，重点覆盖事件入口、扩展方式、状态约束与改造建议。

### 8.1 关键对象与职责速查



#### `GUIViewer`（编排核心）

- 统一初始化 `gui` 与 `viewer3D`
- 管理插件包加载与工具栏事件绑定
- 维护生命周期：`init()`、`dispose()`
- 双向挂载：`viewer3D.ROOT`、`gui.ROOT`



#### `viewer3D`（引擎核心）

- 负责模型加载、渲染、选择与相机控制
- 通过 `extensionManager` 管理扩展插件
- 运行时数据入口：`sceneManager`、`selection`、`renderManager`



#### `gui`（UI 核心）

- 提供工具栏、导航栏、右键菜单、卡片面板（模型树/属性）
- 汇总用户交互入口并驱动业务流程



### 8.2 关键事件清单



#### 工具栏事件

- 漫游开关 `WALK`：切换 Walk 插件 `enabled`
- 默认视角 `defaultViewClick`：触发相机复位
- 虚拟场景 `VIRTUAL_SCENE`：开关时添加/移除 SkyBox 插件
- 剖切开关 `SECTION`：创建/显示/隐藏 Section
- 图模映射 `DRAWING_MAP_MODEL`：懒加载并启停 DrawingMapModel 插件（依赖 `config.cadParams`）
- 测量开关 `MEASURE`：创建/启停 Measure，并刷新交互状态
- 模型树按钮 `modelTreeClick`：显示模型树并初始化数据
- 属性按钮 `modelPropertyClick`：显示属性卡片并触发属性加载



#### 选择事件（Selection）

- `selected`：选中构件后刷新属性并联动模型树
- `unselected`：清空属性并取消树节点选中
- `reverse`：处理左右键反选逻辑并显示上下文菜单
- `clear`：清理菜单状态

#### 设置持久化与视口网格

- UI SDK 在浏览器 `localStorage` 中保存设置面板的配置、外观、环境和工具条选项。GUIViewer 初始化时通过 `gui.CARD.setting.getCurrentSettings()` 读取恢复后的快照，并将相机操作、视图立方、悬停、渐进式渲染、光照、曝光和背景参数应用到 Viewer3D。
- 背景网格由 UI 的 `backgroundGridChange` 事件控制。网格开启时，GUIViewer 将 WebGL 清屏透明度设为 `0`，让画布下方的 CSS 网格可见；网格关闭时恢复不透明清屏。
- 虚拟场景开启时，GUIViewer 临时隐藏网格并禁用网格开关；关闭虚拟场景后恢复开启前的网格偏好。临时隐藏不覆盖保存在浏览器中的偏好。虚拟场景期间的背景更新仍保持不透明清屏。
- `viewportBackgroundChange` 会同步视口背景颜色，并按当前网格/虚拟场景状态设置清屏透明度。

注意：GUIViewer 运行时依赖 `vendor/NIVIOBIM-GraphicsEngineUI-SDK/` 中包含 `getCurrentSettings()` 和网格事件接口的 UI SDK 产物。更新 UI 源码后，应同步对应 SDK，否则 GUIViewer 仍会加载旧接口。



#### 剖切与测量联动事件

- `sliceLineSelect`
- `sliceLineHover`
- `sliceLineHoverOut`

用途：将剖切线拾取结果传递给测量模块，实现剖切环境下的可测量交互。

### 8.3 状态约束（强一致性建议）

为避免交互冲突，以下规则建议视为不可破坏约束：

1. 剖切框可见时，常规选择应关闭
2. 测量开启时，常规选择应关闭（避免抢占拾取）
3. 测量关闭且剖切不干扰时，恢复常规选择
4. 涉及 `selection.enabled` 的改动，应统一从单一状态函数出发

> 建议：避免在多个模块散点直接改写 `selection.enabled`，防止状态竞态。



### 8.4 新增插件接入模板



#### 接入步骤

1. 在插件注册表中声明插件名与默认开关
2. 在初始化模块中新增插件工厂函数
3. 在工具栏绑定入口添加开关/点击逻辑
4. 若涉及交互互斥，将状态纳入统一交互状态管理
5. 增加销毁逻辑与异常兜底
6. 补充文档与验收用例



#### 参考伪代码

```javascript
// 1) 注册
PLUGINS.NewFeature = ['NEW_FEATURE', false];

// 2) 绑定按钮事件
gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.NEW_FEATURE, (bool) => {
  let plugin = extensionManager.getPlugin(PLUGINS.NewFeature[0], PLUGINS.NewFeature[1]);
  if (!plugin) {
    plugin = ToolbarInit.newFeature(viewer3D, gui, config);
    extensionManager.addPlugin(PLUGINS.NewFeature[0], plugin, PLUGINS.NewFeature[1]);
  }
  plugin.enabled = bool;
  applyInteractionState(); // 若涉及互斥逻辑
});
```

> 说明：`applyInteractionState` 实际是 `_toolbarEventInit` 内部的闭包函数（见 `src/GUIViewer.js`），并非全局函数；伪代码仅示意调用位置，落地时请在对应作用域内调用。



### 8.5 常见改造任务与建议落点



#### 1) 新增工具栏按钮

- 改动点：`ToolbarInit` + `_toolbarEventInit`
- 注意：按钮激活态与卡片显示态需同步



#### 2) 调整属性面板字段

- 改动点：`SelectionAndModelProperty` 中的属性加载与渲染逻辑
- 注意：本地与在线模型属性来源差异



#### 3) 模型树性能优化

- 改动点：模型树初始化与节点联动逻辑
- 建议：按需展开、懒加载、减少全树扫描



#### 4) 新增业务联动（如问题标注）

- 建议新增独立模块，避免侵入核心状态控制函数
- 通过统一事件入口接入，防止耦合膨胀



### 8.6 错误处理与可观测性建议



#### 错误处理最低要求

- 插件初始化失败：不中断主流程，提示并降级
- 模型树加载失败：显示“无模型结构数据”，保留基础浏览
- 属性加载失败：显示“该模型无属性数据”并记录错误上下文



#### 日志与埋点建议

- 功能埋点：按钮点击、插件启停、失败原因
- 性能埋点：模型加载耗时、属性加载耗时、模型树初始化耗时
- 稳定性埋点：异常次数、回退触发次数



## 9. 技术支持

- 官方文档: [NIVIOBIM开发文档](https://www.niviobim.com/docs/)
- 联系人: 李南南
- 联系方式: 186 1220 3599
- 官方网站: [https://www.niviobim.com](https://www.niviobim.com)
- 公司官网: [https://www.nwydbim.com](https://www.nwydbim.com)



## 10. 开源说明

- 本项目由北京逆维悦动科技有限公司开源发布。
- 项目致力于降低企业研发与用工成本，助力企业降本增效，推动 BIM 行业健康发展。
- 为个人开发者与二次开发者提供完善的学习文档与开发资源，共建开放、高效的 BIM 技术生态。



## 11. 许可证

MIT License - 详见 LICENSE 文件

---

最后更新: 2026年11月
