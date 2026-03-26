# NIVIOBIM-GUIViewer
## 1. Project Overview

NIVIOBIM-GUIViewer is a professional GUI viewer for a lightweight BIM graphics platform built on WebGL technology. It provides an efficient 3D building information model visualization solution, supporting fast BIM model loading, rendering, and interactive operations. It is widely used for digital presentation and collaboration in the construction industry.

![NIVIOBIM Lightweight Graphics Engine](./public/images/example.png)

**Tech Stack**:  
ES6 + Webpack + Three.js + NIVIOBIM-GraphicsEngine-SDK + NIVIOBIM-GraphicsEngineUI-SDK

## 2. Features

### 2.1 Core Features
- 🎯 **BIM Model Loading**: Supports model files in GLB and NIVIO formats
- 🖱️ **Interactive Operations**: Model selection, rotation, zooming, and panning
- 🎨 **Visual Rendering**: High-quality 3D model rendering
- 🔧 **Toolbar**: A rich set of operational tools

### 2.2 Plugin System
- **Cube View**: 3D navigation cube
- **Virtual Scene**: Skybox environment
- **Section Module**: Model sectioning
- **Drawing-to-Model Mapping**: CAD drawing and model mapping
- **Measurement Tools**: Distance and angle measurement
- **Model Tree**: Hierarchical structure display
- **Walkthrough**: First-person roaming

### 2.3 Performance Optimization
- ⚡ **Lazy Loading**: Load plugins on demand to reduce the initial bundle size
- 📦 **Code Splitting**: Optimized Webpack configuration
- 🔄 **External Dependencies**: Externalized SDK files for better cache utilization

## 3. Quick Start

### 3.1 Requirements
- Node.js 14.0+
- npm 6.0+

### 3.2 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd GUIViewer
   ```

2. **Initialize submodules**
   ```bash
   git submodule update --init
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

4. **Run in development mode**
   ```bash
   npm start
   ```
   Visit http://localhost:8082

5. **Build for production**
   ```bash
   npm run build
   ```

### 3.3 Basic Usage

```javascript
import GUIViewer from './src/GUIViewer.js';

// Create a configuration
const config = new GUIViewer.Config();
config.container = document.getElementById('App');

// Initialize the viewer
GUIViewer.Initializer(config, (viewer) => {
    console.log('Viewer initialized successfully');
    viewer.init();
}, (error) => {
    console.error('Failed to initialize viewer:', error);
});
```

## 4. Project Structure

```text
GUIViewer/
├── src/                    # Source code
│   ├── GUIViewer.js        # Main viewer class
│   └── init/               # Initialization modules
│       ├── ToolbarInit.module.js                  # Toolbar initialization
│       ├── SelectionAndModelProperty.module.js    # Selection and properties
│       └── ModelTreeAndModelProperty.module.js    # Model tree
├── vendor/                 # Third-party SDKs
│   ├── NIVIOBIM-GraphicsEngine-SDK/               # Graphics engine SDK
│   └── NIVIOBIM-GraphicsEngineUI-SDK/             # UI SDK
├── public/                 # Static assets
│   ├── images/             # Image assets
│   │   ├── ground/         # Ground textures
│   │   └── skyboxs/        # Skybox textures
│   └── models/             # Model files
├── dist/                   # Build output
├── webpack.config.js       # Webpack configuration
├── index.html              # Main page
├── local.html              # Local mode page
├── index.js                # Main entry file
├── local.js                # Local mode entry file
├── app.css                 # Stylesheet
└── package.json            # Project configuration
```

## 5. Development Guide

### 5.1 Custom Configuration

```javascript
const config = new GUIViewer.Config();
config.container = document.getElementById('container');
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/'; // SDK path
config.setStaticPath('./public/models/'); // Static resource path
// For more configuration options, refer to the API documentation
```

## 6. Highlights of the Webpack Configuration

This project uses a highly optimized Webpack setup.

### 6.1 Multi-entry Configuration
- `index.js` - Main application entry
- `local.js` - Local mode entry

### 6.2 Development Server
- Port: 8082
- Hot reload support
- Automatically opens the browser

### 6.3 Build Optimization
- Automatic compression and optimization in production mode
- CSS extracted and minified separately
- Static assets automatically copied to the `dist` directory
- Hot reload in development mode

## 7. FAQ

### 7.1 Runtime Issues

**Q: Model loading failed**  
A: Check the model file path and format, and make sure GLB or NIVIO is supported.

**Q: The page is blank**  
A: Check the browser console for errors and confirm that all dependencies are loaded correctly.

**Q: The development server cannot start**  
A: Make sure port 8082 is not in use and verify that your Node.js version meets the requirements.

### 7.2 Performance Issues

**Q: The page loads slowly**  
A: Use a production build, enable gzip compression, and use a CDN for acceleration.

## 8. Detailed R&D Appendix (Development Guide)

This appendix is intended for developers, implementers, and maintainers. It serves as an engineering supplement to the main document, focusing on event entry points, extension patterns, state constraints, and refactoring recommendations.

### 8.1 Key Objects and Responsibilities

#### `GUIViewer` (Orchestration Core)
- Initializes both `gui` and `viewer3D`
- Manages plugin package loading and toolbar event binding
- Maintains the lifecycle: `init()` and `dispose()`
- Establishes two-way mounting: `viewer3D.ROOT` and `gui.ROOT`

#### `viewer3D` (Engine Core)
- Handles model loading, rendering, selection, and camera control
- Manages extension plugins through `extensionManager`
- Runtime data entry points: `sceneManager`, `selection`, and `renderManager`

#### `gui` (UI Core)
- Provides the toolbar, navigation bar, context menu, and card panels (model tree / properties)
- Aggregates user interaction entry points and drives business workflows

### 8.2 Key Events

#### Toolbar Events
- Walkthrough toggle: switches the `enabled` state of the Walk plugin
- Default view: resets the camera
- Section toggle: creates / shows / hides Section
- Measurement toggle: creates / starts / stops Measure and refreshes interaction state
- Model tree button: shows the model tree and initializes data
- Property button: shows the property card and triggers property loading

#### Selection Events
- `selected`: refreshes properties and synchronizes the model tree after a component is selected
- `unselected`: clears properties and deselects the tree node
- `reverse`: handles left/right reverse-click logic and shows the context menu
- `clear`: clears the menu state

#### Section and Measurement Interaction Events
- `sliceLineSelect`
- `sliceLineHover`
- `sliceLineHoverOut`

Purpose: pass section-line picking results to the measurement module so measurement interactions work correctly in sectioned scenes.

### 8.3 State Constraints (Strong Consistency Recommendations)

To avoid interaction conflicts, the following rules should be treated as non-breaking constraints:

1. When the section box is visible, normal selection should be disabled.
2. When measurement is enabled, normal selection should be disabled to avoid pick conflicts.
3. When measurement is disabled and sectioning is not interfering, normal selection should be restored.
4. Any changes involving `selection.enabled` should be routed through a single state-management function.

> Recommendation: avoid changing `selection.enabled` directly in multiple scattered modules to prevent state races.

### 8.4 Template for Adding a New Plugin

#### Integration Steps
1. Declare the plugin name and default switch in the plugin registry.
2. Add a plugin factory function in the initialization module.
3. Add switch / click logic at the toolbar binding entry.
4. If interaction mutual exclusion is involved, include the state in unified interaction-state management.
5. Add cleanup logic and exception fallback handling.
6. Update documentation and acceptance test cases.

#### Reference Pseudocode

```javascript
// 1) Register
PLUGINS.NewFeature = ['NEW_FEATURE', false];

// 2) Bind button event
gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.NEW_FEATURE, (bool) => {
  let plugin = extensionManager.getPlugin(PLUGINS.NewFeature[0], PLUGINS.NewFeature[1]);
  if (!plugin) {
    plugin = ToolbarInit.newFeature(viewer3D, gui, config);
    extensionManager.addPlugin(PLUGINS.NewFeature[0], plugin, PLUGINS.NewFeature[1]);
  }
  plugin.enabled = bool;
  applyInteractionState(); // If mutual exclusion logic is involved
});
```

### 8.5 Common Refactoring Tasks and Recommended Touchpoints

#### 1) Add a New Toolbar Button
- Touchpoints: `ToolbarInit` + `_toolbarEventInit`
- Note: keep the button active state synchronized with the card display state

#### 2) Adjust Property Panel Fields
- Touchpoints: property loading and rendering logic in `SelectionAndModelProperty`
- Note: local and online models may have different property data sources

#### 3) Optimize Model Tree Performance
- Touchpoints: model tree initialization and node-linkage logic
- Recommendation: on-demand expansion, lazy loading, and reducing full-tree scans

#### 4) Add New Business Linkage (such as issue annotations)
- Recommendation: add an independent module to avoid intruding into core state-control functions
- Integrate through a unified event entry to prevent excessive coupling

### 8.6 Error Handling and Observability Recommendations

#### Minimum Error Handling Requirements
- Plugin initialization failure: do not interrupt the main flow; show a prompt and degrade gracefully
- Model tree loading failure: display "No model structure data" while preserving basic browsing capabilities
- Property loading failure: display "This model has no property data" and record the error context

#### Logging and Tracking Recommendations
- Feature tracking: button clicks, plugin start/stop, failure reasons
- Performance tracking: model loading time, property loading time, model tree initialization time
- Stability tracking: exception count and fallback trigger count

### 8.7 Regression Test Recommendations (After Incremental Refactoring)

- [ ] Model loading progress displays correctly (local / online)
- [ ] No conflict when switching between sectioning and measurement
- [ ] Selection and property linkage works correctly
- [ ] Two-way synchronization between the model tree and 3D selection works correctly
- [ ] No obvious memory growth after repeatedly enabling and disabling plugins
- [ ] No lingering event listeners or rendering anomalies after disposal

## 9. Technical Support

- Official documentation: [NIVIOBIM Development Docs](https://www.niviobim.com/docs/)
- Contact person: Li Nannan
- Contact number: 186 1220 3599
- Official website: https://www.niviobim.com
- Company website: https://www.nwydbim.com

## 10. Open Source Statement

- This project is open sourced by Beijing Niwei Yuedong Technology Co., Ltd.
- The project is committed to reducing enterprise R&D and labor costs, helping improve cost efficiency and promoting the healthy development of the BIM industry.
- It provides comprehensive learning documentation and development resources for individual developers and secondary developers, contributing to an open and efficient BIM technology ecosystem.

## 11. License

MIT License - See the LICENSE file for details.

---

Last updated: March 2026
