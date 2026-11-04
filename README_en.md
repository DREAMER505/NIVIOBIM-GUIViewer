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

> Enabled by default: Cube View and Walkthrough; all other plugins are lazy-loaded/enabled on demand at runtime (see `GUIViewer.PLUGINS`).

- **Cube View** (enabled by default): 3D navigation cube
- **Virtual Scene**: Skybox environment
- **Section Module**: Model sectioning
- **Drawing-to-Model Mapping**: CAD drawing and model mapping
- **Measurement Tools**: Distance and angle measurement
- **Model Tree**: Hierarchical structure display
- **Walkthrough** (enabled by default): First-person roaming



### 2.3 Performance Optimization

- ⚡ **Lazy Loading**: Plugin packages are loaded on demand via runtime dynamic `import()` (`window.loadPluginPackage`), reducing the initial bundle size
- 🔄 **External Dependencies**: The SDK is imported as an external ESM and copied to the build output via CopyWebpackPlugin, improving cache reuse
- 🛠️ **Build Optimization**: Terser minification and separate CSS extraction/minification in production mode (note: `splitChunks`/`runtimeChunk` are currently disabled, so no build-time code splitting is performed)



## 3. Quick Start



### 3.1 Requirements

- Node.js ≥ 18.12 (20 / 22 LTS recommended)
- npm ≥ 9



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
  - Online (SaaS) mode: visit `http://localhost:8082/index.html?viewId=<model-id>`
  - Local mode: visit `http://localhost:8082/local.html` and drag a local `.nivio` / `.glb` file into the window to load it
  - Note: The main entry `index.html` relies on the `viewId` URL parameter. If it is missing, the app shows "Model not found!" and stops. The dev server opens the root path by default, which will not load a model unless `viewId` is provided.
5. **Build for production**
  ```bash
   npm run build
  ```



### 3.3 Basic Usage

```javascript
import GUIViewer from './src/GUIViewer.js';

const domElem = document.getElementById('App');
// SaaS mode: viewId identifies the model; in local mode a placeholder name can be used
const modelName = new URL(location.href).searchParams.get('viewId');

// Constructor signature: (modelName, container)
const config = new GUIViewer.Config(modelName, domElem);
config.setStaticPath('./public/models/');
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/';
// Local mode: config.currentLoadType = GUIViewer.Config.LoadType.Local; (defaults to SaaS)

// Initialize the viewer
GUIViewer.Initializer(config, (guiViewer) => {
    window.guiViewer = guiViewer;
    // Note: guiViewer.init() is called automatically once the model finishes loading; no manual call is needed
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
│   ├── NIVIOBIM-GraphicsEngine-SDK/               # Graphics engine SDK (submodule)
│   └── NIVIOBIM-GraphicsEngineUI-SDK/             # UI SDK (submodule)
├── sdk/                    # GUIViewer release artifacts (standalone submodule; build output)
├── public/                 # Static assets
│   ├── images/             # Image assets
│   │   ├── ground/         # Ground textures
│   │   └── skyboxs/        # Skybox textures
│   └── models/             # Model files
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
// Constructor signature: (modelName, container)
const config = new GUIViewer.Config(modelName, document.getElementById('container'));
config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/'; // SDK path (defaults to ./vendor/)
config.setStaticPath('./public/models/'); // Static resource path (written to STAIC_PATH)
config.currentLoadType = GUIViewer.Config.LoadType.Local; // Defaults to SaaS; this switches to local mode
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
- Static assets automatically copied to the `sdk` directory
- Hot reload in development mode

> Production builds write release files directly to the `sdk/` submodule and preserve its Git metadata and README during cleanup. `dist/` is no longer the active build output directory.



## 7. FAQ



### 7.1 Runtime Issues

**Q: Model loading failed**  
A: Check the model file path and format, and make sure GLB or NIVIO is supported.

**Q: The page is blank**  
A: Check the browser console for errors and confirm that all dependencies are loaded correctly.

**Q: The development server cannot start**  
A: Make sure port 8082 is not in use and verify that your Node.js version meets the requirements (≥ 18.12).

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

- Walkthrough toggle `WALK`: switches the `enabled` state of the Walk plugin
- Default view `defaultViewClick`: resets the camera
- Virtual scene `VIRTUAL_SCENE`: adds/removes the SkyBox plugin when toggled
- Section toggle `SECTION`: creates / shows / hides Section
- Drawing-to-model mapping `DRAWING_MAP_MODEL`: lazy-loads and toggles the DrawingMapModel plugin (requires `config.cadParams`)
- Measurement toggle `MEASURE`: creates / starts / stops Measure and refreshes interaction state
- Model tree button `modelTreeClick`: shows the model tree and initializes data
- Property button `modelPropertyClick`: shows the property card and triggers property loading



#### Selection Events

- `selected`: refreshes properties and synchronizes the model tree after a component is selected
- `unselected`: clears properties and deselects the tree node
- `reverse`: handles left/right reverse-click logic and shows the context menu
- `clear`: clears the menu state

#### Persisted Settings and Viewport Grid

- The UI SDK saves the Configuration, Appearance, Environment, and Toolbar settings in the browser's `localStorage`. During initialization, GUIViewer reads the restored snapshot through `gui.CARD.setting.getCurrentSettings()` and applies camera controls, cube view, hover behavior, progressive rendering, lighting, exposure, and background values to Viewer3D.
- The UI's `backgroundGridChange` event controls the viewport grid. When enabled, GUIViewer sets the WebGL clear alpha to `0`, revealing the CSS grid beneath the canvas. When disabled, it restores opaque clearing.
- Enabling the virtual scene temporarily hides the grid and disables its toggle. Disabling the virtual scene restores the grid preference that was active before entry; this temporary suppression does not overwrite the browser-saved preference. The viewport remains opaque while the virtual scene is active.
- `viewportBackgroundChange` updates the viewport color and applies clear transparency according to the current grid and virtual-scene state.

Note: GUIViewer loads the UI SDK artifact from `vendor/NIVIOBIM-GraphicsEngineUI-SDK/`. It must include `getCurrentSettings()` and the grid event interface. After updating UI source, synchronize the corresponding SDK artifact or GUIViewer will continue loading an older interface.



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

> Note: `applyInteractionState` is actually a closure inside `_toolbarEventInit` (see `src/GUIViewer.js`), not a global function. The pseudocode only illustrates the call site; invoke it within the appropriate scope when implementing.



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



## 9. Technical Support

- Official documentation: [NIVIOBIM Development Docs](https://www.niviobim.com/docs/)
- Contact person: Li Nannan
- Contact number: 186 1220 3599
- Official website: [https://www.niviobim.com](https://www.niviobim.com)
- Company website: [https://www.nwydbim.com](https://www.nwydbim.com)



## 10. Open Source Statement

- This project is open sourced by Beijing Niwei Yuedong Technology Co., Ltd.
- The project is committed to reducing enterprise R&D and labor costs, helping improve cost efficiency and promoting the healthy development of the BIM industry.
- It provides comprehensive learning documentation and development resources for individual developers and secondary developers, contributing to an open and efficient BIM technology ecosystem.



## 11. License

MIT License - See the LICENSE file for details.

---

Last updated: November 2026
