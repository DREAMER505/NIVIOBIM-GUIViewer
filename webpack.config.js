const path = require('path');

const NodePolyfillWebpackPlugin = require('node-polyfill-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
    // mode: "development",
    mode: "production",
    entry: path.join(__dirname,'NIVIOBIM.module.js'),
    output: {
        path: path.join(__dirname,'dist'),
        filename: "NIVIOBIM.bundle.js",
        //filename: "[id]-[name].js",
        libraryTarget: "umd",
        library: "NIVIOBIM"
    },
    //loader 配置
    module:{
        rules: [
            {
            test: /\.worker\.js$/,
            use:{
                loader:'worker-loader',
                options: {
                    // 允许将内联的 web worker 作为 BLOB
                    inline:'no-fallback'
                }
            },
        },
            {
                test: /\.wasm$/,
                type: 'webassembly/experimental', // 或者使用 'webassembly/sync'，取决于你的项目需求
                loader: 'wasm-loader',
            },
            {
                test: /\.css$/i,
                use:[{
                    loader: MiniCssExtractPlugin.loader,
                },'css-loader'],
            }
        ]
    },
    plugins: [
        new NodePolyfillWebpackPlugin(),
        new MiniCssExtractPlugin({
            filename:'NIVIOBIM.bundle.css',
            chunkFilename:'[id].css'
        })
    ],
    stats: {
        children: true
    },
    resolve: {
        fallback:{
            fs:false
        }
    }
}
