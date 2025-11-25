# NIVIOBIM GUI Viewer

## 版权说明
1. 本文件为[北京逆维悦动科技有限公司](https://www.niviobim.com)所有，开发的代码供大家参考使用。
2. NIVIOBIM-GraphicsEngine 请查看[文档](https://www.niviobim.com/docs/)

## 项目概述

NIVIOBIM-GUIViewer 是一个基于WebGL技术的专业BIM轻量化图形平台GUI查看器。该平台提供高效的三维建筑信息模型可视化解决方案，支持BIM模型的快速加载、渲染和交互操作，广泛应用于建筑行业的数字化展示和协作。

![NIVIOBIM轻量化图形引擎](./public/images/example.png)

**版本**: 2.1.0  
**技术栈**: ES6 + Webpack + Three.js

## 功能特性

### 核心功能
- 🎯 **BIM模型加载**: 支持GLB和NIVIO格式模型文件
- 🖱️ **交互操作**: 模型选择、旋转、缩放、平移
- 🎨 **可视化渲染**: 高质量的三维模型渲染
- 🔧 **工具栏**: 丰富的操作工具集合

### 插件系统
- **立方体视图**: 3D导航立方体
- **虚拟场景**: 天空盒环境
- **剖切模块**: 模型剖切功能
- **图模映射**: CAD图纸与模型映射
- **测量工具**: 距离、角度测量
- **模型树**: 层级结构展示
- **漫游功能**: 第一人称视角漫游

### 性能优化
- ⚡ **懒加载**: 插件按需加载，减少初始包大小
- 📦 **代码分割**: Webpack优化配置
- 🔄 **外部依赖**: SDK文件外部化，提高缓存利用率

## 快速开始

### 环境要求
- Node.js 14.0+
- npm 6.0+

### 安装步骤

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

3. **开发模式运行**
   ```bash
   npm start
   ```
   访问 http://localhost:8082

4. **生产构建**
   ```bash
   npm run build
   ```

### 基本使用

```javascript
import GUIViewer from './src/GUIViewer.js';

// 创建配置
const config = new GUIViewer.Config();
config.container = document.getElementById('App');

// 初始化查看器
GUIViewer.Initializer(config, (viewer) => {
    console.log('Viewer initialized successfully');
    viewer.init();
}, (error) => {
    console.error('Failed to initialize viewer:', error);
});
```

## 项目结构

```
GUIViewer/
├── src/                    # 源代码目录
│   ├── GUIViewer.js        # 主查看器类
│   └── init/               # 初始化模块
│       ├── ToolbarInit.module.js          # 工具栏初始化
│       ├── SelectionAndModelProperty.module.js # 选择与属性
│       └── ModelTreeAndModelProperty.module.js # 模型树
├── vendor/                 # 第三方SDK
│   ├── NIVIOBIM-GraphicsEngine-SDK/       # 图形引擎SDK
│   └── NIVIOBIM-GraphicsEngineUI-SDK/     # UI界面SDK
├── public/                 # 静态资源
│   ├── images/             # 图片资源
│   │   ├── ground/         # 地面纹理
│   │   └── skyboxs/        # 天空盒纹理
│   └── models/             # 模型文件
├── dist/                   # 构建输出目录
├── webpack.config.js       # Webpack配置
├── index.html              # 主页面
├── local.html              # 本地模式页面
├── index.js                # 主入口文件
├── local.js                # 本地模式入口文件
├── app.css                 # 样式文件
└── package.json            # 项目配置
```

## 开发指南

### 自定义配置

```javascript
const config = new GUIViewer.Config();
config.container = document.getElementById('container');
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/'; // SDK路径配置
config.setStaticPath('./public/models/'); // 静态资源路径
// 更多配置选项请参考API文档
```

## Webpack配置特点

本项目使用高度优化的Webpack配置：

### 多入口配置
- `index.js` - 主应用入口
- `local.js` - 本地模式入口

### 开发服务器
- 端口: 8082
- 热重载支持
- 自动打开浏览器

### 构建优化
- 生产模式自动压缩和优化
- CSS单独提取和压缩
- 静态资源自动复制到dist目录
- 开发模式热重载

### 运行问题

**Q: 模型加载失败**  
A: 检查模型文件路径和格式，确保支持GLB或NIVIO格式

**Q: 页面空白**  
A: 检查浏览器控制台错误信息，确认所有依赖正确加载

**Q: 开发服务器无法启动**  
A: 确保端口8082未被占用，检查Node.js版本是否符合要求

### 性能问题

**Q: 页面加载缓慢**  
A: 使用生产构建，启用gzip压缩，利用CDN加速

## 技术支持

- 官方文档: [NIVIOBIM开发文档](https://www.niviobim.com/docs/)
- 技术支持: dreamer@niviobim.com
- 联系人:李南南
- 联系方式:186 1220 3599
- 官方网站: https://www.niviobim.com
- 公司官网: https://www.nwydbim.com

## 开源说明

本代码为NIVIOBIM-GUIViewer图形引擎的源代码，开源供大家进行学习使用。

## 许可证

MIT License - 详见LICENSE文件

---

*最后更新: 2025年11月*
*版本: 2.1.0*
