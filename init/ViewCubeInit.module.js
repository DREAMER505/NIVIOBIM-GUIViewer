import {PluginPackage} from '../../GraphicsEngine/dist/viewer3D.bundle.js';

function CubeViewInit(viewer3D,options){
    const CubeView = PluginPackage.ViewCube;
    return new CubeView(viewer3D,options);
}

export {
    CubeViewInit
}
