import {ModelTreeAndModelProperty} from "./ModelTreeAndModelProperty.module.js";

let PluginPackage;
/**
 * 工具条按钮功能的初始化
 * **/
class ToolbarInit {

    static setPluginPackage(value){
        PluginPackage = value;
    }

    static defaultView(viewer3D) {
        const sceneBoundingSphere = viewer3D.sceneManager.sceneBoundingSphere;
        const center = sceneBoundingSphere.center;
        viewer3D.sceneManager.cameraManager.setOrbitCtrlPoint(center);
        viewer3D.sceneManager.cameraManager.orbitCtrl.reset(false);
        viewer3D.sceneManager.cameraManager.fitToSphere(sceneBoundingSphere,true);
    }

    static measure(viewer3D, gui) {
        viewer3D.selection.enabled = false;

        // const sceneManager = viewer3D.sceneManager;
        const model = viewer3D.selection.model;
        const Measure = PluginPackage.Measure;
        const measure = new Measure(viewer3D,{});
        measure.setModel(model);
        measure.addEventListener('update', () => {
            viewer3D.allRender();
        });
        measure.enabled = true;
        
        const settingUIMeasure = gui.CARD.measure.setting;
        //初始化垂直约束、标高、单位、精度参数
        measure.constraintEnable = settingUIMeasure.currentVerticalConstraint;
        switch (settingUIMeasure.currentLevelReference) {
            case 'RELATIVE':
                measure.setCurrentLevelMode(Measure.LEVEL_MODE.RELATIVE);
                break;           
            case 'ABSOLUTE':
                measure.setCurrentLevelMode(Measure.LEVEL_MODE.ABSOLUTE);
                break;
            }
        updateUnitAndPrecision(settingUIMeasure.currentUnit, settingUIMeasure.currentPrecision);

        //UI交互
        gui.CARD.measure.addEventListener('mode', (event) => {
            const mode = event.object;
            switch (mode) {
                case 'distanceMode':
                    measure.setCurrentMode(Measure.MODE.DISTANCE);
                    break;
                case 'levelMode':
                    measure.setCurrentMode(Measure.MODE.LEVEL);
                    break;
                case 'angleMode':
                    measure.setCurrentMode(Measure.MODE.ANGEL);
                    break;
                case 'areaClosingLineMode':
                    measure.setCurrentMode(Measure.MODE.CLOSED_LINE_AREA);
                    break;
                case 'areaSurfaceMode':
                    measure.setCurrentMode(Measure.MODE.MESH_SURFACE_AREA);
                    break;
                case 'volumeMode':
                    measure.setCurrentMode(Measure.MODE.MESH_VOLUME);
                    break;
            }
        });
        gui.CARD.measure.addEventListener('clear', () => {
            measure.clear();
        });
        //配置
        gui.CARD.measure.addEventListener('apply', (event) => {
            const {precision, unit , verticalConstraint , levelReference} = event.object;
            console.log(event.object);
            updateUnitAndPrecision(unit, precision);

            //设置约束功能
            measure.constraintEnable = verticalConstraint;
            //设置标高测量的参考面
            switch (levelReference) {
                case 'RELATIVE':
                    measure.setCurrentLevelMode(Measure.LEVEL_MODE.RELATIVE);
                    break;           
                case 'ABSOLUTE':
                    measure.setCurrentLevelMode(Measure.LEVEL_MODE.ABSOLUTE);
                    break;
            }
        });

        function updateUnitAndPrecision(unit, precision) {
            //接口转换
            function transUnit(unit) {
                switch (unit) {
                    case 'km':
                        unit = Measure.UNIT.KM;
                        break;
                    case 'm':
                        unit = Measure.UNIT.M;
                        break;
                    case 'dm':
                        unit = Measure.UNIT.DM;
                        break;
                    case 'cm':
                        unit = Measure.UNIT.CM;
                        break;
                    case 'mm':
                        unit = Measure.UNIT.MM;
                        break;
                }
                return unit;
            }

            function transPrecision(precision) {
                switch (precision) {
                    case "1":
                        precision = Measure.PRECISION.ONE;
                        break;
                    case "2":
                        precision = Measure.PRECISION.TWO;
                        break;
                    case "3":
                        precision = Measure.PRECISION.THREE;
                        break;
                    case '4':
                        precision = Measure.PRECISION.FOUR;
                        break;
                    case '5':
                        precision = Measure.PRECISION.FIVE;
                        break;
                }
                return precision;
            }

            const UNIT = transUnit(unit);
            const PRE = transPrecision(precision);

            if (UNIT !== measure.currentUnit) {
                measure.setCurrentUnit(UNIT);
            }
            if (PRE !== measure.currentPrecision) {
                measure.setCurrentPrecision(PRE);
            }
        }

        return measure;
    }

    static section(viewer3D, gui) {
        const section = new PluginPackage.Section(viewer3D,{});
        const interval = section.getBoxInterval();
        //1.开启引擎剖切

        //2.初始化GUI slider,每一次初始化，都会覆盖原来的
        const guiSection = gui.CARD.section;

        guiSection.init(
            interval.min.x, interval.max.x,
            interval.min.y, interval.max.y,
            interval.min.z, interval.max.z
        );

        const {clippingBoxVisible,clippingLine} = guiSection.uiState;
        //ui 驱动插件状态
        section.setBoxVisible(clippingBoxVisible);
        section.sliceLinesEnabled = clippingLine;
        section.sliceLineRayEnabled = false;

        guiSection.addEventListener('rest', () => {
            //1.重置剖切框
            section.reset();
            //2.更新场景包围盒
            viewer3D.sceneManager.sceneBoundingSphere.copy(section.getBoundingSphere());
            viewer3D.sceneManager.sceneBoundingBox.copy(section.getBoundingBox());
        });
        //2.添加恢复默认监听事件,UI控制Plugin
        //3.添加剖切盒显示与隐藏的监听事件，UI控制Plugin
        guiSection.addEventListener('visible', (event) => {
            section.setBoxVisible(event.visible);
            viewer3D.selection.enabled = !event.visible;
            //更新selction的默认点
            const center = section.getBoundingBoxCenter();
            viewer3D.selection.setInitViewPoint(center);
            viewer3D.sceneManager.cameraManager.setOrbitCtrlPoint(center); 
        });

        //4.添加Slider,剖切框、planes联动事件;
        //4.1 剖切盒影响滚动条
        section.addEventListener('update', () => {
            viewer3D.allRender();
        });
        section.addEventListener('drag', (event) => {
            const face = event.object.face;
            if (!face) return;
            switch (face.materialIndex) {
                case 0:
                    guiSection.setSliderX(-section.planes[0].constant, guiSection.sliderX.getValue()[1]);
                    break;
                case 1:
                    guiSection.setSliderX(guiSection.sliderX.getValue()[0], section.planes[1].constant);
                    break;
                case 2:
                    guiSection.setSliderY(-section.planes[2].constant, guiSection.sliderY.getValue()[1]);
                    break;
                case 3:
                    guiSection.setSliderY(guiSection.sliderY.getValue()[0], section.planes[3].constant);
                    break;
                case 4:
                    guiSection.setSliderZ(-section.planes[4].constant, guiSection.sliderZ.getValue()[1]);
                    break;
                case 5:
                    guiSection.setSliderZ(guiSection.sliderZ.getValue()[0], section.planes[5].constant);
                    break;
            }            
            viewer3D.controllingRender();
        });
        section.addEventListener('dragend', () => {
            //剖切结束后，视点要以剖切盒的中心点为基准。
            //1.更新场景包围盒
            viewer3D.sceneManager.sceneBoundingSphere.copy(section.getBoundingSphere());
            viewer3D.sceneManager.sceneBoundingBox.copy(section.getBoundingBox()); 
            //2.实时更新中心
            const center = viewer3D.sceneManager.sceneBoundingSphere.center;
            viewer3D.sceneManager.cameraManager.setOrbitCtrlPoint(center); 
            //3.控制渲染结束
            viewer3D.controlEndRender();
        });
        //4.2 剖切条影响剖切盒
        guiSection.addEventListener('slider', (event) => {
            const {status, axis, index, sign, value} = event.object;
            switch (status) {
                case 'change':
                    section.moveTo(axis, index, sign, value);
                    section.updateSliceLines({ clearOnly: true });
                    viewer3D.controllingRender();
                    break;
                case 'slideStop':
                    //1.更新场景包围盒
                    viewer3D.sceneManager.sceneBoundingSphere.copy(section.getBoundingSphere());
                    viewer3D.sceneManager.sceneBoundingBox.copy(section.getBoundingBox()); 
                    //2.实时更新中心
                    const center = viewer3D.sceneManager.sceneBoundingSphere.center;
                    viewer3D.sceneManager.cameraManager.setOrbitCtrlPoint(center); 
                    //3.更新剖切面的线段
                    section.updateSliceLines();
                    //4.控制渲染结束
                    viewer3D.controlEndRender();
                    break;
            }
        })

        guiSection.addEventListener('clippingLine', (event) => {
            section.sliceLinesEnabled = event.bool;
            viewer3D.allRender();
        });

        //设置过滤器
        const selectionFilter = section.selectionFilter;
        section.setSelectionFilterFirstOnly(true);
        viewer3D.selection.setFilter(selectionFilter);
        viewer3D.selection.enabled = false;  //射线拾取关闭
        section.enabled = true;  //剖切框开启
        return section;
    }

    static skybox(viewer3D, parameters = {}) {
        // Use the procedural sky by default; cubemap mode remains available
        // to callers that explicitly configure six skybox URLs.
        const skyBox = new PluginPackage.SkyBox(viewer3D,{ skyMode: 'procedural', ...parameters });
        skyBox.addEventListener('render',()=>{
            viewer3D.allRender();
        })
        skyBox.enabled = true;
        return skyBox;
    }

    static drawMapModel(viewer3D, gui, config) {
        const guiDmm = gui.CARD.drawingMapModel;
        guiDmm.init(config.cadParams);
        const dmm = new PluginPackage.DrawingMapModel(viewer3D,{});
        dmm.enabled = true; //开启
        dmm.addEvent(dmm, 'update', () => {
            viewer3D.allRender();
        });
        guiDmm.addEventListener('apply', (event) => {
            const obj = event.object;
            if (obj.activate) {
                gui.progress.show();
                dmm.load(config, obj.name, (obj) => {
                    if (obj.status === 'end') {
                        gui.progress.hide();
                    }
                    gui.progress.value = obj.value;
                }, (obj) => {
                    if (obj.status === 'existed') gui.progress.hide();
                })
            } else {
                dmm.removeCAD(obj.name);
            }
        });

        return dmm;
    }

    static setting(viewer3D, gui) {
        const cManger = viewer3D.sceneManager.cameraManager;
        const rManger = viewer3D.renderManager;
        const lManger = viewer3D.sceneManager.lightManger.directionalLight;
        const selection = viewer3D.selection;

        const setting = gui.CARD.setting;
        const currentSettings = typeof setting.getCurrentSettings === 'function'
            ? setting.getCurrentSettings()
            : null;
        const configSettings = currentSettings?.config;
        const appearanceSettings = currentSettings?.appearance;
        const environmentSettings = currentSettings?.environment;
        const {configDefault, environmentDefault, appearanceDefault} = setting;
        //1.初始化
        const VIEW_MODES = Object.freeze({
            ORTHOGRAPHIC: 'orthographic',
            PERSPECTIVE: 'perspective'
        });
        gui.viewCube.addEvent(gui.viewCube, 'viewModeChange', (event) => {
            const {mode} = event;
            switch (mode) {
                case VIEW_MODES.ORTHOGRAPHIC:
                    cManger.setOrthographicCameraToCurrent();
                    viewer3D.allRender();
                    break;
                case VIEW_MODES.PERSPECTIVE:
                    cManger.setPerspectiveCameraToCurrent();
                    viewer3D.allRender();
                    break;
            }
        })

        cManger.reverseRotate(configSettings?.rightMouseRotate ?? configDefault.mouseConfig.mouseRight);
        selection.reverseMouseButton(configSettings?.rightMouseRotate ?? configDefault.mouseConfig.mouseRight);

        cManger.reverseDollyDirection(configSettings?.reverseDolly ?? configDefault.mouseConfig.reDolly);
        cManger.setRotateSpeed(configSettings?.rotationSpeed ?? configDefault.mouseConfig.rotateSpeed.value);
        cManger.setTruckSpeed(configSettings?.moveSpeed ?? configDefault.mouseConfig.truckSpeed.value);
        cManger.setDollySpeed(configSettings?.dollySpeed ?? configDefault.mouseConfig.dollySpeed.value);
        cManger.setDampingFactor(configSettings?.damping ?? configDefault.mouseConfig.dampingFactor.value);

        //2.appearance
        selection.enableHover = appearanceSettings?.mouseHover ?? appearanceDefault._mouseMover;
        rManger.progressEnabled = appearanceSettings?.progressiveRendering ?? appearanceDefault._progressiveRendering;
        //3.env
        let backgroundGridEnabled = appearanceSettings?.backgroundGrid ?? setting._getBackgroundGridEnabled?.() ?? true;
        let virtualSceneActive = false;
        let viewportBackgroundColor = setting.viewportBackgroundColor;
        const updateRendererBackground = () => {
            const gridVisible = backgroundGridEnabled && !virtualSceneActive;
            rManger.glRender.setClearColor(viewportBackgroundColor, gridVisible ? 0 : 1);
            viewer3D.allRender();
        };
        rManger.glRender.setClearColor(viewportBackgroundColor, backgroundGridEnabled ? 0 : 1);
        lManger.intensity = environmentSettings?.lightIntensity ?? environmentDefault._lightIntensity.value;
        rManger.setToneMappingExposure(environmentSettings?.toneMappingExposure ?? environmentDefault._toneMappingExposure.value);
        const viewCubeEnabled = configSettings?.viewCube ?? configDefault.mouseConfig.viewCube;
        if (viewCubeEnabled) gui.viewCube.show();
        else gui.viewCube.hide();

        // The UI emits startup events before GUIViewer subscribes. Expose a small
        // adapter for the virtual-scene controller to suppress the grid temporarily.
        setting.addEventListener('virtualSceneStateChange', (event) => {
            virtualSceneActive = Boolean(event.bool);
            updateRendererBackground();
        });
        //2.添加监听
        //2.1 config
        setting.addEventListener('reverseRotate', (event) => {
            cManger.reverseRotate(event.bool);
            selection.reverseMouseButton(event.bool);
        });
        setting.addEventListener('reverseDolly', (event) => {
            cManger.reverseDollyDirection(event.bool);
        });
        gui.viewCube.addEventListener('close', () => {
            setting._config._mouseSetting._viewCube.checked = false;
            setting.saveLocalSettings?.();
            //gui.viewCube.hide();
        });
        setting.addEventListener('viewCubeChange', (event) => {
            if (event.bool) {
                gui.viewCube.show();
            } else {
                gui.viewCube.hide();
            }
        });
        setting.addEventListener('rotationSpeedChange', (event) => {
            cManger.setRotateSpeed(event.value);
        });
        setting.addEventListener('truckSpeedChange', (event) => {
            cManger.setTruckSpeed(event.value);
        });
        setting.addEventListener('dollySpeedChange', (event) => {
            cManger.setDollySpeed(event.value);
        });
        setting.addEventListener('dampChange', (event) => {
            cManger.setDampingFactor(event.value);
        });
        //2.2 appearance
        setting.addEventListener('mouseHover', (event) => {
            selection.enableHover = event.bool;
            if (event.bool === false) selection.clearHover();
        });
        setting.addEventListener('progressiveRendering', (event) => {
            rManger.progressEnabled = event.bool;
        })
        //2.3 evn
        setting.addEventListener('viewportBackgroundChange', (event) => {
            viewportBackgroundColor = event.color;
            updateRendererBackground();
        });
        setting.addEventListener('backgroundGridChange', (event) => {
            backgroundGridEnabled = Boolean(event.bool);
            updateRendererBackground();
        });
        setting.addEventListener('lightIntensityChange', (event) => {
            lManger.intensity = event.value;
            viewer3D.allRender();
        });
        setting.addEventListener('toneMappingExposureChange', (event) => {
            rManger.setToneMappingExposure(event.value);
            viewer3D.allRender();
        });

    }

    static modelTree = ModelTreeAndModelProperty;

    static walk(viewer3D,gui){
        // const cameraManager = viewer3D.sceneManager.cameraManager;
        // const selection = viewer3D.selection;
        const guiWalk = gui.CARD.walk;
        const fpsControl = new PluginPackage.FirstPersonCtrl(viewer3D,{});

        //1.初始化,UI驱动参数配置
        fpsControl.moveSpeed = guiWalk.moveSpeed;
        fpsControl.enableGravity = guiWalk._gravity.checked;
        fpsControl.enableCollision = guiWalk._collision.checked;

        guiWalk.addEventListener('gravity',(event)=>{
            fpsControl.enableGravity = event.bool;
        });
        guiWalk.addEventListener('collision',(event)=>{
            fpsControl.enableCollision = event.bool;
        });
        guiWalk.addEventListener('moveSpeedChange',(event)=>{
            fpsControl.moveSpeed = event.speed;
        });

        if(guiWalk.isMobile){
            guiWalk.mobileDevice.addEventListener('move',eightDirection);
            guiWalk.mobileDevice.addEventListener('end',()=>{
                fpsControl.__isMoving = false;
                fpsControl.moveStop();
            });
            guiWalk.mobileDevice.addEventListener('up',(event)=>{
                if(event.enabledMove === true){
                    fpsControl.moveUp();
                }else{
                    fpsControl.stopUp();
                }
            });

            guiWalk.mobileDevice.addEventListener('down',(event)=>{
                if(event.enabledMove === true){
                   fpsControl.moveDown();
                }else{
                    fpsControl.stopDown();
                }
            });
            function eightDirection(event){
                fpsControl.__isMoving = true;
                const deg = Math.round(event.data.angle.degree,1);
                /*
                     圆模型，以0°为基准，逆时针旋转360°，取正负15°为阈值区间。
                     一共八个方向
                */

                //初始化
                fpsControl.moveStop();

                if((deg>=0 && deg <=15) || (deg>=345 && deg <=360))
                {
                    //right
                    fpsControl.moveRight();
                }else if(deg >15 && deg <75){
                    //right-up
                    fpsControl.moveRight();
                    fpsControl.moveFront();
                }else if(deg >= 75 && deg <=105){
                    //up
                    fpsControl.moveFront();
                }else if(deg >105 && deg <165){
                    //left-up
                    fpsControl.moveLeft();
                    fpsControl.moveFront();
                }else if(deg >=165 && deg <= 195){
                    //left
                    fpsControl.moveLeft();
                }else if(deg >195 && deg < 255){
                    //left-down
                    fpsControl.moveLeft();
                    fpsControl.moveBack();
                }else if(deg >=255 && deg <= 285){
                    //down
                    fpsControl.moveBack();
                }else if(deg >285 && deg < 345){
                    //right-down
                    fpsControl.moveRight();
                    fpsControl.moveBack();
                }
            }
        }
        return fpsControl;
    }
}

export {
    ToolbarInit
}
