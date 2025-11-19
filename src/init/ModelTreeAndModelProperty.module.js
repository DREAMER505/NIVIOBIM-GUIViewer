import {Utils} from "../../vendor/NIVIOBIM-GraphicsEngine-SDK/core/viewer3D@2.1.0.module.js" ;
import {guiPropertyCreate,guiPropertyClear} from "./SelectionAndModelProperty.module.js";

//2.模型树
/**
 * @param {Viewer3D} viewer3D
 * @param {GUI} gui
 * **/
function ModelTreeAndModelProperty(viewer3D,gui){
    //2.1 viewer3D
    const selection = viewer3D.selection;
    const sceneManager = viewer3D.sceneManager;
    const cameraManager = sceneManager.cameraManager;
    const models = sceneManager.dataManager.models;
    const meshMaterial = selection.selectionMeshMaterial;
    const lineMaterial = selection.selectionLineMaterial;
    const loadType = viewer3D.config.loadType;
    const model = selection.model;

    //2.2 GUI
    const guiModeTree = gui.CARD.modelTree;
    const tree = guiModeTree.zTree;

    function initEvent(modelTreeData) {
        if (modelTreeData) {
            guiModeTree.init(modelTreeData);

            function delegate(treeNode, callback) {
                Utils.pre_traverse(treeNode, (node) => {
                    //最后一个结点为实例结点
                    if (node.isParent === false) {
                        models.forEach(optimumGroup => {
                            callback(optimumGroup, node);
                        })
                    }
                });
                viewer3D.allRender();
            }

            //存在
            guiModeTree.addEventListener('onCheck', (event) => {
                const treeNode = event.treeNode;
                delegate(treeNode, (optimumGroup, node) => {
                    optimumGroup.setVisibleByUniqueId(node.uId, node.checked);
                });
            });
            guiModeTree.addEventListener('onClick', (event) => {
                //2.清空选择
                selection.clear();

                //3.得到选择结点实例
                const treeNode = event.treeNode;

                let sphere = null;

                delegate(treeNode, (model, tNode) => {

                    const object = model.getInstance(tNode.uId, meshMaterial, lineMaterial);

                    if (object) {
                        selection.addPick(object.node);
                        sphere = sphere ? sphere.union(object.boundingSphere) : object.boundingSphere.clone();
                    }
                });

                //4.吸附
                if (sphere) {
                    cameraManager.fixToSphere(sphere, true);
                }
                //5.更新模型属性gui
                if (selection.currentSelectedCount === 1) {
                    guiPropertyCreate(gui,viewer3D, selection._pickerGroup.children[0].userData.databaseId);
                } else {
                    guiPropertyClear(gui);
                }
            });
            guiModeTree.addEventListener('cancel', () => {
                selection.clear();
                guiPropertyClear(gui);
            });
        }
    }

    if(!tree){ //不存在,初始化
        switch (loadType){
            case 'LOCAL':
                initEvent(model.userData.modelTree);
                break;
            default:
                viewer3D.loadModelTree(model).then(modelTreeObject=>{
                    initEvent(modelTreeObject.modelTree);
                }).catch(error=>{
                    //利用自己层级构件的模型树
                    console.error(error);
                    guiModeTree._setContext('无模型结构数据');
                });
                break;
        }
    }
}

function linkModelTree(gui, uId) {
    const guiModeTree = gui.CARD.modelTree;
    const zTree = guiModeTree.zTree;

    cancelNode(gui);

    if (zTree) {
        const node = zTree.getNodesByFilter(function (node) {
            if (node.uId === uId) {
                return node;
            }
        }, true);
        zTree.selectNode(node);
    }
}

function cancelNode(gui){
    const guiModeTree = gui.CARD.modelTree;
    const zTree = guiModeTree.zTree;
    zTree?.cancelSelectedNode();
}

export {
    ModelTreeAndModelProperty,
    linkModelTree,
    cancelNode
}