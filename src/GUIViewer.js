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
function loadedInfoCompose(progress, gui, viewer3D) {
    // 标题栏文字：流式加载取配置的 name
    if (viewer3D && viewer3D.config) {
        if (viewer3D.config.currentLoadType === 'Local') {
            if (progress && progress.name) {
                gui.navbar.projectName = getFileNameWithoutExtension(progress.name);
            }
        } else {
            gui.navbar.projectName = viewer3D.config.modelName;
        }
    }
    if (progress.status === 'close') {
        gui.ROOT.init();
        setTimeout(gui.progress.hide, 500);
    } else {
        gui.progress.show();
        gui.progress.value = parseInt(progress.loaded / progress.total * 100);
    }
}
function loadedGltfCompose(progress, gui, viewer3D) {
    // 标题栏文字：本地 glb 加载取文件名（已由加载入口写入 config.modelName）
    if (viewer3D && viewer3D.config && viewer3D.config.modelName) {
        gui.navbar.projectName = viewer3D.config.modelName;
    }
    if (progress.status === 'loading') {
        gui.progress.show();
        gui.progress.value = progress.value;
    } else if (progress.status === 'disposing') {
        gui.progress.setValue = 99;
    } else {
        gui.ROOT.init();
        gui.progress.hide();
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
        //3.初始化引擎
        const viewer3D = Viewer3D.Initializer(engineConfig, onProgress,errorCallback);
        //4.实例化GUI
        const guiViewer = new GUIViewer(viewer3D,gui,config);
        if(successCallback instanceof Function) successCallback(guiViewer);

        function onProgress (progress) {
            //加载的是nivio格式的模型，无论是本地还是网络，都是通过流加载的。
            if(progress.loadType === 'STREAM'){
                loadedInfoCompose(progress, gui, viewer3D);
            //加载的是glb格式，无论是本地的，还是网络的，都是通过进度加载的。
            }else{
                loadedGltfCompose(progress, gui, viewer3D);
            }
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
    constructor(viewer3D,gui,config) {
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
            gui.toolbar.activeToggle(gui.toolbar.BUTTONS.VIRTUAL_SCENE,(bool)=>{
                if(bool === true){
                    const skybox = ToolbarInit.skybox(viewer3D);
                    extensionManager.addPlugin(this.PLUGINS.VRScene[0],skybox,this.PLUGINS.VRScene[1]);
                }else{
                    extensionManager.removePlugin(this.PLUGINS.VRScene[0],this.PLUGINS.VRScene[1]);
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
            //1.导航器初始化
            const CubeView = PluginPackage.ViewCube;
            const cubeView = new CubeView(viewer3D,{
                    containerDom:gui.viewCube.body,
                    fontDataUrl:`${config.Vendor_PATH}threeJs/fonts/helvetiker_regular.typeface.json`
                });
            extensionManager.addPlugin(this.PLUGINS.CubeView[0],cubeView,this.PLUGINS.CubeView[1]);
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
                    switch (extension) {
                        case acceptExtension.glb:
                            viewer3D.loadLocalGlb(
                                file,
                                ()=>{},
                                (progress)=>{loadedGltfCompose(progress, gui, viewer3D);},
                                (error) => console.error('加载失败:', error)
                            );
                            break;                    
                        case acceptExtension.nivio:
                            viewer3D.loadLocalModel(
                            file,
                            ()=>{},
                            (progress)=>{loadedInfoCompose(progress,gui,viewer3D);},
                            (error) => console.error('加载失败:', error)
                            );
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
        this.viewer3D.dispose();
        this.gui.dispose();
    }
}

export default GUIViewer;
