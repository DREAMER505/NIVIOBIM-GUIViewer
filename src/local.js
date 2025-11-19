// 当页面加载完成后，隐藏 loading 屏幕，显示实际内容
window.addEventListener('load', function() {
    // 隐藏加载屏幕
    document.getElementById('loading-screen').style.display = 'none';
    // 显示页面内容
    document.getElementById('content').style.display = 'block';
});
//1。定义一个变量
let guiViewer;
window.onload = function(){
    console.log("所有资源加载完毕！");
//2.获取container
    const domElem = document.getElementById('App');
//3.模型的名称
    const modelName = "";
//4.实例化Config
    const config = new NIVIOBIM.GraphicsEngine.Config(modelName,domElem);
    config.loadType = 'LOCAL';
//5.初始化引擎
    NIVIOBIM.GUIViewer.Initializer(
        config,
        //successCallback -成功的回调函数
        (GUIViewerInstance)=>{
            guiViewer = GUIViewerInstance;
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
}
