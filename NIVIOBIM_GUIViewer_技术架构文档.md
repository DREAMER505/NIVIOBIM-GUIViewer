# NIVIOBIM GUIViewer 技术架构文档

## 1. 系统边界

GUIViewer 是浏览器端应用壳和依赖集成层，依赖分发的 GraphicsEngine SDK 与 GraphicsEngineUI SDK。业务入口负责准备模型配置和容器；查看器编排代码创建引擎、装配 UI、选择插件并连接用户操作。三维渲染、模型解析和引擎插件逻辑分别归属 GraphicsEngine。

```text
index.html / local.html
  └─ src/GUIViewer.js（查看器编排与 Config）
      ├─ GraphicsEngine SDK（Viewer3D、Config、PluginPackage）
      ├─ GraphicsEngineUI SDK（界面组件与 UI 插件）
      ├─ init/（模型树、属性、工具栏等宿主适配）
      └─ public/（示例图像、天空盒、地面等静态资源）
```

## 2. 入口与模块

| 文件/目录 | 职责 |
| --- | --- |
| `index.html` | 在线查看页面；从 URL 读取 `viewId` 并启动查看器 |
| `local.html`、`local.js` | 本地文件浏览入口和文件选择/拖放流程 |
| `src/GUIViewer.js` | 配置并组合引擎、UI 和插件，管理查看器初始化 |
| `src/init/` | 模型树、属性选择及工具栏等初始化适配 |
| `vendor/NIVIOBIM-GraphicsEngine-SDK/` | 引擎 SDK 及其运行资源 |
| `vendor/NIVIOBIM-GraphicsEngineUI-SDK/` | UI SDK 及其样式和图标依赖 |
| `webpack.config.js` | 页面入口、资源复制、开发服务器和生产构建 |

## 3. 初始化及模型加载

典型启动链路为：页面读取 URL/本地文件参数 → 校验模型标识或文件 → 创建容器及 `GUIViewer.Config` → 初始化 GraphicsEngine Viewer3D → 装配 UI 并绑定引擎事件 → 加载模型 → 将进度和错误反馈到页面。各版本配置及具体回调签名以当前 `src/GUIViewer.js` 与 SDK 为准。

在线入口依赖 `viewId` 指示模型；本地入口走独立文件加载流程。部署时需要保证模型 API/静态资源地址、跨域策略和 SDK 资源路径均可访问。仓库 vendor SDK 包含压缩格式所需的解码/归档资源，实际支持格式以对应 SDK loader 实现为准。

## 4. 插件与交互适配

查看器将引擎插件包和 UI 插件集合连接起来。插件可以通过 `GUIViewer.PLUGINS` 等运行时配置按需启用；README 当前说明视图立方体和漫游默认启用。`src/init/` 下的适配模块负责将引擎选中对象、模型层级、构件属性和工具栏操作传递给 UI。应避免在页面入口中重复实现引擎内部的选择或渲染逻辑。

## 5. 技术栈与构建

- JavaScript ES Modules，Webpack 5。
- 运行时依赖本地 vendor 中的 GraphicsEngine 与 UI SDK；Webpack 配置负责静态 SDK/公共资源的复制和页面打包。
- `npm start` 启动开发服务器（默认端口 8082）；`npm run build` 构建发布包。
- 在线开发地址格式：`/index.html?viewId=<模型ID>`；本地入口：`/local.html`。
- 项目依赖包含 WebAssembly/worker/polyfill 相关加载支持，具体打包行为以 `webpack.config.js` 为准。

## 6. 部署配置关注点

1. 保持 GraphicsEngine core、插件包和 UI SDK 版本相容，升级时同步版本化资源路径。
2. 将 `public/`、vendor SDK、插件包及构建页面一并部署，检查生产环境资源 URL。
3. 在线模型服务需提供合法 `viewId` 对应的数据与访问权限；查看器不会自行授予模型访问权限。
4. 本地文件模式需在浏览器支持的文件选择/拖放场景下运行；浏览器安全策略可能限制直接通过 `file://` 加载模块和 Worker，宜使用 HTTP(S) 服务。

## 7. 故障定位

- 页面提示模型不存在：确认在线 URL 含有效 `viewId`。
- 页面启动但无模型：查看浏览器网络面板中的模型请求、静态 SDK 及 worker/WASM 资源请求。
- 工具没有响应：检查插件启用配置、SDK 版本、UI 初始化和 `src/init/` 事件绑定。
- 本地模型无法打开：确认文件扩展名与 loader 支持一致，并通过开发服务器而非受限的本地文件协议运行。

## 8. 文档与源码关系

本文件描述 GUIViewer 的组合层。引擎类 API、插件参数和源码 JSDoc 规则分别由 `GraphicsEngine` 的 API 文档和 `mds/AI_Doc_Generation_Framework.md` 维护；UI 控件实现见 `UI` 项目文档。
