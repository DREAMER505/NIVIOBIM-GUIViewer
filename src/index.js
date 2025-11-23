import * as NIVIOBIM from './GUIViewer-SDK@v2.1.0.js'
// 当页面加载完成后，隐藏 loading 屏幕，显示实际内容
window.addEventListener('load', function() {
    // 隐藏加载屏幕
    document.getElementById('loading-screen').style.display = 'none';
    // 显示页面内容
    document.getElementById('content').style.display = 'block';
});
window.NIVIOBIM = NIVIOBIM;
window.onload = function(){
    console.log("所有资源加载完毕！");

    // const cadLinks = [
    //     {
    //         'id':'level_1',
    //         'name':'第一层',
    //         'children':[
    //             '机房布置图',
    //         ]
    //     },
    // ];
//2.获取container
    const domElem = document.getElementById('App');
//3.模型的名称
    const modelName = ResloveUrl(location.href);
    if(!modelName){      
        return alert('模型不存在!');
    }
//4.实例化Config
    const config = new NIVIOBIM.GraphicsEngine.Config(modelName,domElem);
    config.setStaticPath('./public/models/');
// 设置依赖库的路径    
    config.Vendor_PATH = './vendor/NIVIOBIM-GraphicsEngine-SDK/vendor/';
    //1:本地模式 
    //config.currentLoadType = NIVIOBIM.GraphicsEngine.Config.LoadType.Local;
    //2.SaaS模式(默认)
    //config.currentLoadType = NIVIOBIM.GraphicsEngine.Config.LoadType.SaaS;
//5.初始化引擎
    NIVIOBIM.GUIViewer.Initializer(
        config,
        //successCallback -成功的回调函数
        (GUIViewerInstance)=>{
            window.guiViewer = GUIViewerInstance;
            //监听渐进式渲染的进程，非必要
            guiViewer.viewer3D.addEvent(guiViewer.viewer3D,'processInfo',(event)=>{
                //解构
                const {processInfo} = event;
                console.log(`显示：${processInfo.currentShow},隐藏：${processInfo.currentHide}`)
            });
        },
        //failCallback -失败的回调函数
        (error)=>{
            console.error(error);
        }
    );
    function ResloveUrl(url){
        // 获取参数值
        const urlObject = new URL(url);
        return urlObject.searchParams.get("viewId");
    }
}
