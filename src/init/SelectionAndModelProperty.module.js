//添加selection事件，当选择了物体后，加载属性信息，并传值给UI。目前采用的非数据库形式，后续改用数据库。
import {linkModelTree,cancelNode} from "./ModelTreeAndModelProperty.module.js";

function guiPropertyClear(gui){
    const guiModelPro = gui.CARD.modelProperty;
    guiModelPro.clearData();
    guiModelPro.createData('提示','请选择一个构件');
}

/**
 * @param {GUI} gui
 * @param {Viewer3D} viewer3D
 * @param {int} databaseId
 * **/
function guiPropertyCreate(gui,viewer3D,databaseId){

    //guiPropertyClear(gui);

    const guiModelPro = gui.CARD.modelProperty;
    // const modelProperty = viewer3D.selection.model.userData.modelProperty;
    //
    // if(modelProperty){
    //     guiModelPro.createDataByDictionary(modelProperty[databaseId]);
    // }

    initModelProperty(gui,viewer3D).then(modelProperty=>{
        guiModelPro.createDataByDictionary(modelProperty[databaseId]);
    })
}

function initModelProperty(gui,viewer3D){
    //guiPropertyClear(gui);
    const uiModelProperty = gui.CARD.modelProperty;
    const model = viewer3D.selection.model;

    return new Promise((resolve, reject) => {
        const modelProperty = model.userData.modelProperty;

        if(modelProperty) return resolve(modelProperty);

        viewer3D.loadModelProperty(model).then(_modelProperty=>{
            resolve(_modelProperty);
        }).catch(
            onerror => {
                reject(onerror);
                uiModelProperty.createData('提示','该模型无属性数据');
            }
        );
    });
}

//1.模型属性
/**
 * @param {GUI} gui
 * @param {Viewer3D} viewer3D
 * **/
function selection(gui,viewer3D){

    const selection = viewer3D.selection;

    selection.addEventListener('selected',async (event)=>{

        const {databaseId,uId} = event.object.userData;
        const model = selection.model;
        if(!model.userData.modelProperty && viewer3D.config.loadType !=='LOCAL') await viewer3D.loadModelProperty(model);

        const modelProperty = selection.model.userData.modelProperty;

        if(modelProperty){
            guiPropertyCreate(gui,viewer3D,databaseId);
            //模型树联动
            linkModelTree(gui, uId);
        }
    });

    selection.addEventListener('unselected',()=>{
        guiPropertyClear(gui);
        cancelNode(gui);
    });
}

//2.菜单内容
function contextMenuInit(gui,viewer3D){
    const selection = viewer3D.selection;
    const contextMenu = gui.contextMenu;

    const menu_clearSelection = contextMenu.createItem('menu_clearSelection','清除选择');
    const menu_switchModelProperty = contextMenu.createItem('menu_switchModelProperty','查看属性');

    //1.监听选中事件，弹出菜单
    selection.addEventListener('reverse',(event)=>{
        const left = selection.mouse.LEFT,right = selection.mouse.RIGHT,event1 = event.object;
        //3.检查鼠标的相反性
        switch (selection.currentMouse) {
            case left:
                //相反才行
                if(event1.button === right){
                    toggleMenu();
                }
                break;
            case right:
                //相反才行
                if(event1.button === left){
                    toggleMenu();
                }
                break;
        }

        function toggleMenu(){
            if(selection.currentSelectedCount > 0){
                contextMenu.itemShowByElem(menu_switchModelProperty);  //显示属性item
            }else{
                contextMenu.itemHideByElem(menu_switchModelProperty);  //隐藏属性item
            }
            contextMenu.moveTo(event1.clientX,event1.clientY);
        }
    })
    //2.1 清除内容
    selection.addEvent(menu_clearSelection,'click',()=>{
        selection.clear();
        guiPropertyClear(gui);
        contextMenu.hide();
    });
    //2.2 查看属性
    selection.addEvent(menu_switchModelProperty,'click',()=>{
        gui.CARD.modelProperty.show();  //切换card状态  （+）
        gui.toolbar.BUTTONS.MODEL_PROPERTY.classList.add('active');  //同步toolbarBtn （+）
        contextMenu.hide();  //隐藏菜单   （-）
    });
    //2.3
    selection.addEventListener('clear',()=>{
        contextMenu.clear();
    })

}

/**
 * 选中物体后的查看模型属性事件
 * **/
function SelectionAndModelProperty(viewer3D,gui){
    selection(gui,viewer3D);
    contextMenuInit(gui,viewer3D);
}

export {SelectionAndModelProperty,initModelProperty,guiPropertyCreate,guiPropertyClear};


