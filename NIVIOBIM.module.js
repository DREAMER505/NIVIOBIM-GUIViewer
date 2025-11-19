/**
 * @license
 * Copyright 2010-2022 北京逆维悦动科技有限公司 Authors
 * @see https://www.niviobim.com
 * **/
import * as UI from '../UI/dist/UINIVIOBIM.bundle.js';
import * as GraphicsEngine from '../GraphicsEngine/dist/viewer3D.bundle.js';
import {CubeViewInit} from "./init/ViewCubeInit.module.js";
import {ToolbarInit} from "./init/ToolbarInit.module.js";
import {SelectionAndModelProperty,initModelProperty} from "./init/SelectionAndModelProperty.module.js";

import '../UI/dist/UINIVIOBIM.bundle.css';

const {GUI} = UI;
const {Config,Viewer3D} = GraphicsEngine;
const nwydExtension = '.nivio';

/**
 * 表示一个Viewer的类
 * **/
class GUIViewer{
    /**
     * 插件注册集
     *
     * **/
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
     * @param {Config} config - 配置类实例;
     * @param {function(GUIViewer)} successCallback - 成功的回调函数;
     * @param {function(Error)} errorCallback -失败的回调函数;
     **/
    static Initializer(config,successCallback,errorCallback){
        if(!(config instanceof Config)) {
            console.error(`the first parameter of [${config}] is not a instance of NIVIOBIM's config`);
            return;
        }
        //1.初始化UI界面，这里应该可以利用懒加载
        const gui =  GUI.Initializer(config.container.getAttribute('id'));
        //2.初始化引擎配置
        const engineConfig = config.clone();
        engineConfig.container = gui.graphicsEngineContainer;
        function onProgress (progress) {
            //2.1流逝加载
            switch (config.loadType) {
                case "STREAM":
                case "LOCAL":
                    if (progress.status === 'close') {
                        gui.ROOT.init();
                        setTimeout(gui.progress.hide, 500);
                    } else {
                        gui.progress.show();
                        gui.navbar.projectName = viewer3D.sceneManager.models[0].name;
                        gui.progress.value = parseInt(progress.loaded / progress.total * 100);
                    }
                    break;
                default:
                    if (progress.status === 'loading') {
                        gui.navbar.projectName = viewer3D.sceneManager.models[0].name;
                        gui.progress.show();
                        gui.progress.value = progress.value;
                    } else if (progress.status === 'disposing') {
                        gui.progress.setValue = 99;
                    } else {
                        gui.ROOT.init();
                        gui.progress.hide();
                    }
                    break;
            }
        }
        //3.初始化引擎
        const viewer3D = Viewer3D.Initializer(engineConfig, onProgress,errorCallback);
        //4.实例化GUI
        const guiViewer = new GUIViewer(viewer3D,gui,config);
        if(successCallback instanceof Function) successCallback(guiViewer);
    }

    /**
     * 创建一个Viewer的实例
     * @param {Viewer3D} viewer3D -一个Viewer3D实例
     * @param {GUI} gui -一个GUI实例
     * @param {Config} config -一个Config实例
     **/
    constructor(viewer3D,gui,config) {
        this.name = 'NIVIOBIMEngine';
        /**
         * GraphicEngine 实例
         * **/
        this.viewer3D = viewer3D;
        /**
         * UI 实例
         **/
        this.gui = gui;
        /**
         * Config 实例
         **/
        this.config = config;

        //1.隐藏功能按钮，待加载完毕后再显示
        gui.toolbar.hide();

        this.PLUGINS = GUIViewer.PLUGINS;

        //双向链接
        viewer3D.ROOT = this;
        gui.ROOT = this;

        const extensionManager  = viewer3D.extensionManager;

        const sceneManager = this.viewer3D.sceneManager;
        const camManager = sceneManager.cameraManager;

        //关闭和删除FPS
        this.viewer3D.renderManager.FPS.enabled = false;
        delete this.viewer3D.renderManager._FPS;

        //1.导航器初始化
        const cubeView = CubeViewInit(viewer3D,{containerDom:gui.viewCube.body});
        extensionManager.addPlugin(this.PLUGINS.CubeView[0],cubeView,this.PLUGINS.CubeView[1]);

        //2.构件选择与菜单的联动
        this._selectionAndModelProperty = ()=>{
            SelectionAndModelProperty(viewer3D,gui);
        }

        //3.初始化设置
        ToolbarInit.setting(viewer3D,gui);

        //4.toolbar
        this._toolbarEventInit = ()=>{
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

            //2.工具条初始化
            gui.toolbar.addEventListener('defaultViewClick',()=>{
                ToolbarInit.defaultView(camManager);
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
                    }else{
                        section.setBoxVisible(bool);
                        viewer3D.selection.enabled = !section.boxVisible;
                    }
                }else{
                    section.setBoxVisible(bool);
                    viewer3D.selection.enabled = !section.boxVisible;
                }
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
                let measure = extensionManager.getPlugin(this.PLUGINS.Measure[0],this.PLUGINS.Measure[1]);
                if(!measure){
                    measure = ToolbarInit.measure(viewer3D,gui);
                    extensionManager.addPlugin(this.PLUGINS.Measure[0],measure,this.PLUGINS.Measure[1]);
                }

                viewer3D.selection.enabled = !bool;
                measure.enabled = bool;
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


        //5.添加加载本地模型事件
        gui.navbar.addEvent(gui.navbar,'loadModelClick',(event) =>{
            const input = event.input;
            input.addEventListener('change',(event)=>{
                const files = event.target.files;
                for(let file of files){
                    if(file.name.includes(nwydExtension)){
                        viewer3D.loadLocalModelByStream(file,()=>{},(progress)=>{
                            if (progress.status === 'close') {
                                gui.ROOT.init();
                                setTimeout(gui.progress.hide, 500);
                            } else {
                                gui.progress.show();
                                gui.navbar.projectName = viewer3D.sceneManager.models[0].name;
                                gui.progress.value = parseInt(progress.loaded / progress.total * 100);
                            }
                        },(e)=>{return new Error(e)});
                    }else{
                        alert('错误！您的数据格式不是标准的逆维悦动数据！');
                        break;
                    }
                }
            });
        });
    }

    /**
     * 初始化GUI-Toolbar的可见性和功能
     **/
    init(){
        this.gui.toolbar.show();
        this._selectionAndModelProperty();
        this._toolbarEventInit();
    }
    /**
     * 清除实例
     **/
    dispose(){
        this.viewer3D.dispose();
        this.gui.dispose();
    }
}

export {
    GUIViewer,
    UI,
    GraphicsEngine
}