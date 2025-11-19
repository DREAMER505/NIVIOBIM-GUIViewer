import PluginPackage from '../../vendor/NIVIOBIM-GraphicsEngine-SDK/plugins/PluginPackage@2.1.0.module.js';

function CubeViewInit(viewer3D,options){
    const CubeView = PluginPackage.ViewCube;
    //console.log(CubeView)
    return new CubeView(viewer3D,options);
}

export {
    CubeViewInit
}
