/**
 * @license
 * Copyright 2022-2025 北京逆维悦动科技有限公司 Authors
 * @see https://www.niviobim.com
 * 
 * @file NIVIOBIM GUI Viewer 模块
 * @description 提供BIM模型查看器的GUI界面和功能集成
 * @author NIVIOBIM Team
 * **/
// 使用全局变量引用外部SDK
const { GUI } = window.NIVIOBIM_UI_SDK;
const { Config, Viewer3D } = window.NIVIOBIM_CORE_SDK;
import {ToolbarInit} from "./init/ToolbarInit.module.js";
import {SelectionAndModelProperty,initModelProperty} from "./init/SelectionAndModelProperty.module.js";


const acceptExtension = Object.freeze(
    {
        glb:'glb',
        nivio:'nivio'
    }
);
function getFileExtension(filename) {
    return filename.match(/\.([^.]+)$/)?.[1] || '';
}
function getFileNameWithoutExtension(filename) {
    return filename.replace(/\.[^/.]+$/, "");
}
class ModelLoadingFeedback {
    constructor(gui) {
        this.gui = gui;
        this.activeTask = null;
        this.sequence = 0;
    }

    attach(viewer3D) {
        viewer3D.renderManager.addEventListener('glRenderEnd', () => {
            const task = this.activeTask;
            if (!task || !task.awaitingFirstFrame) return;
            task.awaitingFirstFrame = false;
            task.modelFrameRendered = true;
            this.gui.progress.finishPreparation(task.uiToken);
        });
    }

    begin(modelName = '') {
        this.gui.progress.hide();
        const message = modelName ? `正在读取「${modelName}」…` : '正在读取模型数据…';
        const task = {
            id: ++this.sequence,
            uiToken: this.gui.progress.startPreparation(message),
            awaitingFirstFrame: false,
            modelFrameRendered: false
        };
        this.activeTask = task;
        return task;
    }

    isActive(task) {
        return Boolean(task && task === this.activeTask);
    }

    streamProgress(progress, task) {
        if (!this.isActive(task) || !progress) return;
        const loaded = Number(progress.loaded);
        const total = Number(progress.total);
        const percentage = Number.isFinite(loaded) && Number.isFinite(total) && total > 0
            ? Math.max(0, Math.min(100, loaded / total * 100))
            : null;

        if (progress.status === 'close') {
            this.gui.ROOT.init();
            if (!task.modelFrameRendered) {
                this.gui.progress.waitForFirstRender(task.uiToken);
                task.awaitingFirstFrame = true;
            }
            window.setTimeout(() => {
                if (this.isActive(task)) this.gui.progress.hide();
            }, 500);
            return;
        }

        if (progress.status === 'end') {
            if (!task.modelFrameRendered) {
                this.gui.progress.updatePreparation('正在准备视图并渲染模型…', null, task.uiToken);
                task.awaitingFirstFrame = true;
            }
        } else if (!task.modelFrameRendered && progress.status === 'init') {
            this.gui.progress.updatePreparation('正在读取模型索引…', null, task.uiToken);
        } else if (!task.modelFrameRendered) {
            this.gui.progress.updatePreparation('正在加载模型数据…', percentage, task.uiToken);
        }

        this.gui.progress.show();
        if (percentage !== null) this.gui.progress.value = percentage;
    }

    gltfProgress(progress, task) {
        if (!this.isActive(task) || !progress) return;
        if (progress.status === 'loading') {
            this.gui.progress.show();
            this.gui.progress.value = Number(progress.value) || 0;
            this.gui.progress.updatePreparation('正在读取模型文件…', Number(progress.value), task.uiToken);
        } else if (progress.status === 'disposing') {
            this.gui.progress.hide();
            this.gui.progress.updatePreparation('正在解析模型并准备场景…', null, task.uiToken);
        } else {
            this.gui.ROOT.init();
            this.gui.progress.hide();
            this.gui.progress.waitForFirstRender(task.uiToken);
            task.awaitingFirstFrame = true;
        }
    }

    fail(task) {
        if (!this.isActive(task)) return;
        this.gui.progress.hide();
        this.gui.progress.failPreparation('模型加载失败，请检查文件或网络后重试。', task.uiToken);
        task.awaitingFirstFrame = false;
    }
}

/**
 * NIVIOBIM GUI Viewer 类
 * @class GUIViewer
 * @description 集成图形引擎和UI界面的BIM模型查看器
 * @example
 * // 创建GUIViewer实例
 * GUIViewer.Initializer(config, (viewer) => {
 *   console.log('Viewer initialized successfully');
 * }, (error) => {
 *   console.error('Failed to initialize viewer:', error);
 * });
 */
class GUIViewer{
    
    /**
     * 获取配置类引用
     * @static
     * @returns {Config} 配置类构造函数
     * @example
     * const configClass = GUIViewer.Config;
     * const config = new configClass();
     */
    static get Config(){
        return Config;
    }
    /**
     * 插件注册集
     * @static
     * @type {Object}
     * @property {Array} CubeView - 立方体视图插件 [插件名称, 是否启用]
     * @property {Array} VRScene - 虚拟场景插件 [插件名称, 是否启用]
     * @property {Array} Section - 剖切插件 [插件名称, 是否启用]
     * @property {Array} DrawMapModel - 图模映射插件 [插件名称, 是否启用]
     * @property {Array} Measure - 测量插件 [插件名称, 是否启用]
     * @property {Array} ModelTree - 模型树插件 [插件名称, 是否启用]
     * @property {Array} Walk - 漫游插件 [插件名称, 是否启用]
     */
    static PLUGINS = {
        'CubeView': ['CUBE_VIEW', true],
        'VRScene': ['VR_SCENE', false],
        'Section': ['SECTION', false],
        'DrawMapModel': ['DRAW_MAP_MODEL', false],
        'Measure': ['MEASURE', false],
        'ModelTree': ['MODEL_TREE', false],
        'Walk': ['WALK',true]
    }

    /**
     * 静态方法，初始化Viewer
     * @static
     * @param {Config} config - 配置类实例
     * @param {function(GUIViewer)} successCallback - 成功的回调函数
     * @param {function(Error)} errorCallback - 失败的回调函数
     * @returns {void}
     * @throws {Error} 当配置参数不是Config实例时抛出错误
     * @example
     * GUIViewer.Initializer(config, (viewer) => {
     *   // 初始化成功后的处理
     * }, (error) => {
     *   // 初始化失败后的处理
     * });
     */
    static async Initializer(config,successCallback,errorCallback){
        if(!(config instanceof Config)) {
            console.error(`the first parameter of [${config}] is not a instance of NIVIOBIM's config`);
            return;
        }
        //1.初始化UI界面。
        const gui =  GUI.Initializer(config.container.getAttribute('id'));
        if (config.currentLoadType !== 'Local' && config.modelName) {
            gui.navbar.projectName = config.modelName;
        }
        //2.初始化引擎配置
        const engineConfig = config.clone();
        engineConfig.container = gui.graphicsEngineContainer;
        //3.统一管理模型读取、解析和首次有效渲染提示。
        const loadingFeedback = new ModelLoadingFeedback(gui);
        let initialTask = config.currentLoadType === 'Local'
            ? null
            : loadingFeedback.begin(config.modelName || '');
        const viewer3D = Viewer3D.Initializer(engineConfig, onProgress, handleLoadError);
        loadingFeedback.attach(viewer3D);
        //4.实例化GUI
        const guiViewer = new GUIViewer(viewer3D,gui,config,loadingFeedback);
        if(successCallback instanceof Function) successCallback(guiViewer);

        function onProgress (progress) {
            if (!initialTask) initialTask = loadingFeedback.activeTask || loadingFeedback.begin(progress?.name || config.modelName || '');
            if (!loadingFeedback.isActive(initialTask)) return;
            if(progress.loadType === 'STREAM'){
                loadingFeedback.streamProgress(progress, initialTask);
            }else{
                loadingFeedback.gltfProgress(progress, initialTask);
            }
        }

        function handleLoadError(error) {
            loadingFeedback.fail(initialTask || loadingFeedback.activeTask);
            if (errorCallback instanceof Function) errorCallback(error);
            else console.error('模型加载失败:', error);
        }
    }

    /**
     * 创建一个Viewer的实例
     * @constructor
     * @param {Viewer3D} viewer3D - 图形引擎Viewer3D实例
     * @param {GUI} gui - UI界面实例
     * @param {Config} config - 配置实例
     * @description 初始化GUIViewer实例，设置双向链接，初始化插件和事件处理器
     * @example
     * const viewer = new GUIViewer(viewer3D, gui, config);
     */
    constructor(viewer3D,gui,config,loadingFeedback) {
        /**
         * 实例名称
         * @type {string}
         */
        this.name = 'NIVIOBIM-GUIViewer';
        
        /**
         * 图形引擎实例
         * @type {Viewer3D}
         */
        this.viewer3D = viewer3D;
        
        /**
         * UI界面实例
         * @type {GUI}
         */
        this.gui = gui;
        
        /**
         * 配置实例
         * @type {Config}
         */
        this.config = config;
        this._loadingFeedback = loadingFeedback;

        // 本地拖拽加载时，标题栏取文件名
        viewer3D.renderManager.addEvent(viewer3D.renderManager, 'drag', (event) => {
            const files = event.files;
            if (!files) return;
            for (let file of files) {
                const extension = getFileExtension(file.name);
                if (extension === acceptExtension.glb || extension === acceptExtension.nivio) {
                    const displayName = getFileNameWithoutExtension(file.name);
                    viewer3D.config.modelName = displayName;
                    gui.navbar.projectName = displayName;
                    this._loadingFeedback.begin(displayName);
                    break;
                }
            }
        });

        //1.隐藏功能按钮，待加载完毕后再显示
        gui.toolbar.hide();

        this.PLUGINS = GUIViewer.PLUGINS;

        //2.双向链接
        viewer3D.ROOT = this;
        gui.ROOT = this;

        const extensionManager  = viewer3D.extensionManager;

        //关闭和删除FPS
        this.viewer3D.renderManager.FPS.enabled = false;
        delete this.viewer3D.renderManager._FPS;
        /**
         * 构件选择与菜单的联动初始化
         * @private
         * @type {function}
         */
        this._selectionAndModelProperty = ()=>{
            SelectionAndModelProperty(viewer3D,gui);
        }

        //3.初始化设置
        ToolbarInit.setting(viewer3D,gui);

        this._cubeViewControl = null;
        this._cubeViewResizeObserver = null;
        this._resizeCubeView = () => {
            const cubeView = this._cubeViewControl;
            const container = gui.viewCube.body;
            if (!cubeView || !container) return false;

            // Prefer the public API from the updated graphics-engine SDK.
            if (typeof cubeView.resize === 'function') {
                const resized = cubeView.resize();
                if (resized) viewer3D.allRender();
                return resized;
            }

            // Keep compatibility with the currently vendored SDK until it is rebuilt.
            const width = container.clientWidth;
            const height = container.clientHeight;
            const renderer = cubeView._glRender;
            const camera = cubeView.getCamera?.();
            if (width <= 0 || height <= 0 || !renderer?.setSize || !camera) return false;

            renderer.setPixelRatio?.(window.devicePixelRatio || 1);
            renderer.setSize(width, height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix?.();
            viewer3D.allRender();
            return true;
        };
        this._scheduleCubeViewResize = () => {
            if (typeof window.requestAnimationFrame === 'function') {
                window.requestAnimationFrame(() => this._resizeCubeView());
            } else {
                this._resizeCubeView();
            }
        };
        this._observeCubeViewContainer = (cubeView) => {
            this._cubeViewControl = cubeView;
            const ResizeObserverClass = window.ResizeObserver;
            if (typeof ResizeObserverClass === 'function') {
                this._cubeViewResizeObserver?.disconnect();
                this._cubeViewResizeObserver = new ResizeObserverClass(() => {
                    this._scheduleCubeViewResize();
                });
                this._cubeViewResizeObserver.observe(gui.viewCube.body);
            }
            this._scheduleCubeViewResize();
        };
        gui.CARD.setting.addEventListener('viewCubeChange', (event) => {
            if (event.bool) this._scheduleCubeViewResize();
        });

        /**
         * 工具栏事件初始化
         * @private
         * @type {function}
         * @description 初始化工具栏所有按钮的事件处理器，包括：
         * - 漫游功能
         * - 默认视图
         * - 虚拟场景
         * - 剖切模块
         * - 图模映射
         * - 测量功能
         * - 模型树
         * - 模型属性
         */
        this._toolbarEventInit = (PluginPackage)=>{
            ToolbarInit.setPluginPackage(PluginPackage);

            // 测量开关的UI状态（bool）
            let measureSwitchOn = false;
            let hasSectionVisibilitySyncListener = false;
            let isFirstMeasureAndSection = false;
            // 统一交互状态：避免 selection / measure 被多处逻辑互相覆盖
            // 关系约束（剖切框可见性 / 测量 / selection / 过滤器）：
            // 1) sectionBoxVisible=true  -> selection=false, measure=false, firstOnly=true
            // 2) sectionBoxVisible=false -> measure=measureSwitchOn(UI bool)
            //    - measure=true  -> selection=false, firstOnly=false（返回全部）
            //    - measure=false -> selection=true,  firstOnly=true（只取第一个）
            const applyInteractionState = () => {
                const section = extensionManager.getPlugin(this.PLUGINS.Section[0], this.PLUGINS.Section[1]);
                const measure = extensionManager.getPlugin(this.PLUGINS.Measure[0], this.PLUGINS.Measure[1]);
                const sectionBoxVisible = !!(section && section.enabled && section.boxVisible);
                const measureEnabled = sectionBoxVisible ? false : measureSwitchOn;

                if (measure) {
                    measure.enabled = measureEnabled;
                }

                if (section && section.selectionFilter) {
                    section.setSelectionFilterFirstOnly(!measureEnabled);
                    if(measure) section.sliceLineRayEnabled = measure.enabled;                    
                }
                //确保只绑定一次事件
                if(section && measure && !isFirstMeasureAndSection){
                    isFirstMeasureAndSection = true;
                    //和measure模块联动
                    section.addEvent(section,'sliceLineSelect', (event) => {
                        if(measure.enabled == false) return;
                        const { point, plane, hit, pointerEvent } = event;
                        measure.setSliceLineSelected({
                        point,
                        plane,
                        hit: { ...hit, pointerEvent }
                        });
                    });
                    section.addEvent(section,'sliceLineHover', (event) => {
                        if(measure.enabled == false) return;
                        
                        const { point, plane, hit } = event;
                        measure.setSliceLineHover({ point, plane, hit });
                    });
                    section.addEvent(section,'sliceLineHoverOut', () => {
                        if(measure.enabled == false) return;
                        measure.clearSliceLineHover();
                    });
                    measure.setSliceLineRaycast((raycaster, intersections) => {
                        if(measure.enabled == false) return;
                        section.raycastSliceLine(raycaster, intersections);
                      });
                }

                viewer3D.selection.enabled = sectionBoxVisible ? false : !measureEnabled;
            };

            //1.漫游
            gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.WALK,(bool)=>{
                let walk = extensionManager.getPlugin(this.PLUGINS.Walk[0],this.PLUGINS.Walk[1]);
                if(!walk){
                    walk = ToolbarInit.walk(viewer3D,gui);
                    extensionManager.addPlugin(this.PLUGINS.Walk[0],walk,this.PLUGINS.Walk[1]);
                }
                walk.enabled = bool;

                //关闭gui渐进式渲染
                const pRendering = gui.CARD.setting._appearance._visualQualityOptimization._progressiveRendering;
                pRendering.click();
            })

            //2.默认视角初始化
            gui.toolbar.addEventListener('defaultViewClick',()=>{
                ToolbarInit.defaultView(viewer3D);
            });

            //3.虚拟场景初始化
            gui.CARD.virtualScene.addEventListener('parametersChange', (event) => {
                const skybox = extensionManager.getPlugin(this.PLUGINS.VRScene[0], this.PLUGINS.VRScene[1]);
                if (skybox) skybox.setParameters(event.parameters);
            });
            const setting = gui.CARD.setting;
            const gridToggle = setting._appearance._visualQualityOptimization._backgroundGrid;
            const graphicsContainer = gui.graphicsEngineContainer;
            let virtualSceneActive = false;
            let savedGridPreference = null;
            const syncVirtualSceneGrid = (active) => {
                if (virtualSceneActive === active) return;
                virtualSceneActive = active;
                const currentGridPreference = setting.getCurrentSettings?.().appearance?.backgroundGrid
                    ?? setting._getBackgroundGridEnabled?.()
                    ?? true;

                if (active) {
                    savedGridPreference = currentGridPreference;
                    gridToggle.disabled = true;
                    gridToggle.checked = false;
                    graphicsContainer.classList.remove('background-grid-enabled');
                } else {
                    const restoreGrid = typeof savedGridPreference === 'boolean'
                        ? savedGridPreference
                        : currentGridPreference;
                    gridToggle.disabled = false;
                    gridToggle.checked = restoreGrid;
                    graphicsContainer.classList.toggle('background-grid-enabled', restoreGrid);
                    savedGridPreference = null;
                }
                setting.dispatchEvent({ type: 'virtualSceneStateChange', bool: active });
            };
            gui.toolbar.addEventListener('click',(event)=>{
                const { target, active } = event.object;
                if(target !== gui.toolbar.BUTTONS.VIRTUAL_SCENE) return;

                if(active === true){
                    const skybox = ToolbarInit.skybox(viewer3D, gui.CARD.virtualScene.parameters);
                    extensionManager.addPlugin(this.PLUGINS.VRScene[0],skybox,this.PLUGINS.VRScene[1]);
                    syncVirtualSceneGrid(true);
                }else{
                    extensionManager.removePlugin(this.PLUGINS.VRScene[0],this.PLUGINS.VRScene[1]);
                    syncVirtualSceneGrid(false);
                }
            });

            //4.剖切模块
            gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.SECTION,(bool)=>{
                const section = extensionManager.getPlugin(this.PLUGINS.Section[0],this.PLUGINS.Section[1]);
                if(bool === true){
                    if(!section){
                        const sectionInit = ToolbarInit.section(viewer3D,gui);
                        extensionManager.addPlugin(this.PLUGINS.Section[0],sectionInit,this.PLUGINS.Section[1]);
                        if (!hasSectionVisibilitySyncListener) {
                            gui.CARD.section.addEventListener('visible', () => {
                                const currentSection = extensionManager.getPlugin(this.PLUGINS.Section[0], this.PLUGINS.Section[1]);
                                if (!currentSection) return;
                                applyInteractionState();
                            });
                            hasSectionVisibilitySyncListener = true;
                        }
                    }else{
                        section.setBoxVisible(bool);
                        viewer3D.selection.enabled = !section.boxVisible;
                    }
                }else{
                    section.setBoxVisible(bool);
                    viewer3D.selection.enabled = !section.boxVisible;
                }

                applyInteractionState();
        });

            //5.图模映射
            gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.DRAWING_MAP_MODEL,(bool)=>{
                if(!config.cadParams) return;   //UI初始化参数
                //获取插件
                const dmm = extensionManager.getPlugin(this.PLUGINS.DrawMapModel[0],this.PLUGINS.DrawMapModel[1]);

                //1.如果不存在，则初始化
                if(!dmm) {
                    extensionManager.addPlugin(
                        this.PLUGINS.DrawMapModel[0],
                        ToolbarInit.drawMapModel(viewer3D,gui,config),
                        this.PLUGINS.DrawMapModel[1]);
                    return;
                }
                //2.功能使用切换
                dmm.enabled = bool;
            });

            //6.测量
            gui.toolbar.addSwitchEvent(gui.toolbar.BUTTONS.MEASURE,(bool)=>{
                measureSwitchOn = bool;

                let measure = extensionManager.getPlugin(this.PLUGINS.Measure[0],this.PLUGINS.Measure[1]);
                if(!measure){
                    measure = ToolbarInit.measure(viewer3D,gui);
                    extensionManager.addPlugin(this.PLUGINS.Measure[0],measure,this.PLUGINS.Measure[1]);
                }

                applyInteractionState();
            });

            //7.模型树
            gui.toolbar.addEventListener('modelTreeClick',()=>{
                ToolbarInit.modelTree(viewer3D,gui);
            });

            //8.模型属性
            gui.toolbar.addEventListener('modelPropertyClick',async () => {
                await initModelProperty(gui, viewer3D);
            });
        }

        this._cubeViewInit = (PluginPackage)=>{
            const [pluginName, isUpdate] = this.PLUGINS.CubeView;
            let cubeView = extensionManager.getPlugin(pluginName, isUpdate);

            // Model initialization may run more than once. Keep one cube plugin
            // and one observer for this GUI instance.
            if (!cubeView) {
                const CubeView = PluginPackage.ViewCube;
                cubeView = new CubeView(viewer3D,{
                    containerDom:gui.viewCube.body,
                    fontDataUrl:`${config.Vendor_PATH}threeJs/fonts/helvetiker_regular.typeface.json`
                });
                extensionManager.addPlugin(pluginName,cubeView,isUpdate);
            }

            this._observeCubeViewContainer(cubeView);
        }

        //添加模型加载事件。暂时不支持对多模型添加。
         gui.navbar.addEvent(gui.navbar,'loadModelClick',(event) =>{
            const input = event.input;
            input.addEventListener('change',(event)=>{
                const files = event.target.files;
                for(let file of files){
                    const extension = getFileExtension(file.name);
                    const displayName = getFileNameWithoutExtension(file.name);
                    viewer3D.config.modelName = displayName;
                    gui.navbar.projectName = displayName;
                    const loadingTask = this._loadingFeedback.begin(displayName);
                    switch (extension) {
                        case acceptExtension.glb:
                            viewer3D.loadLocalGlb(
                                file,
                                ()=>{},
                                (progress)=>{
                                    if (!this._loadingFeedback.isActive(loadingTask)) return;
                                    this._loadingFeedback.gltfProgress(progress, loadingTask);
                                },
                                (error) => {
                                    this._loadingFeedback.fail(loadingTask);
                                    console.error('加载失败:', error);
                                }
                            );
                            break;                    
                        case acceptExtension.nivio:
                            viewer3D.loadLocalModel(
                                file,
                                ()=>{},
                                (progress)=>{
                                    if (!this._loadingFeedback.isActive(loadingTask)) return;
                                    this._loadingFeedback.streamProgress(progress, loadingTask);
                                },
                                (error) => {
                                    this._loadingFeedback.fail(loadingTask);
                                    console.error('加载失败:', error);
                                }
                            );
                            break;
                        default:
                            this._loadingFeedback.fail(loadingTask);
                            break;
                    }
                }
            });
        });
    }

    /**
     * 初始化GUI-Toolbar的可见性和功能
     * @returns {void}
     * @description 显示工具栏，初始化选择与模型属性联动，初始化工具栏事件
     * @example
     * viewer.init();
     */
    async init(){   
        const PluginPackage = await window.loadPluginPackage();
        this._selectionAndModelProperty();
        this._toolbarEventInit(PluginPackage.default);
        this._cubeViewInit(PluginPackage.default);   
        this.gui.toolbar.show(); 
    }

    /**
     * 清除实例
     * @returns {void}
     * @description 释放图形引擎和UI界面的资源
     * @example
     * viewer.dispose();
     */
    dispose(){
        this._cubeViewResizeObserver?.disconnect();
        this._cubeViewResizeObserver = null;
        this.viewer3D.dispose();
        this.gui.dispose();
    }
}

export default GUIViewer;
