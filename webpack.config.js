const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const HtmlWebpackPlugin = require("html-webpack-plugin");
const TerserPlugin = require('terser-webpack-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin'); 
const CopyWebpackPlugin = require('copy-webpack-plugin');
const version = require('./package.json').version;

module.exports = (env, argv) => {
      // 根据命令行参数自动确定模式
    const mode = argv.mode || 'development';
    const isProduction = mode === 'production';
    return {
        mode: mode,
        entry: {
            GUIViewer:{
                import: './src/init/GUIViewer.js',
            }
        },
        context: __dirname,
        output: {
            path: path.join(__dirname,'NIVIOBIM-GraphicsEngineGUIViewer-SDK'),
            filename: ()=>{
                return `GUIViewer-SDK@v${version}.js`;
            },
            clean: true,
            library: {
                type: 'module',
            },
            module: true,
        },
        // ===================== 实验性功能 =====================
        experiments: {
            outputModule: true
        },
        // ===================== 开发服务器配置 =====================
        devServer: {
            static: {
                directory: path.join(__dirname, ''),
            },
            compress: true,
            port: 8082,
            hot: true,
            open: true,
            // 开发模式下的额外配置
            client: {
            overlay: {
                errors: true,
                warnings: false
            }
            }
        },
        // ===================== 优化配置 =====================
        optimization: {
            splitChunks: false,
            runtimeChunk: false,
            // 生产模式下的额外优化
            ...(isProduction ? {
            minimize: true,
            minimizer: [
                new TerserPlugin({
                extractComments: false,
                terserOptions: {
                    compress: {
                    drop_console: true,
                    drop_debugger: true,
                    passes: 2
                    },
                    mangle: true,
                    format: { comments: false }
                }
                }),
                new CssMinimizerPlugin({
                    minimizerOptions: {
                        preset: [
                            'default',
                            {
                                discardComments: { removeAll: true }, // 移除所有注释
                            },
                        ],
                    },
                }),
            ]
            } : {})
        },
        //loader 配置
        module:{
            rules: [{
                test: /\.css$/i,
                use:[{
                    loader: MiniCssExtractPlugin.loader,
                },'css-loader'],
            },
                {
                    test: /\.html$/,
                    use: [{
                        loader: 'html-loader',
                        options: {
                            sources: false, // 禁用资源解析，避免解析构建时还不存在的文件
                        }
                    }],
                }
            ]
        },
        // ===================== 开发工具配置 =====================
        devtool: isProduction ? false : 'eval-source-map',
        
        plugins: [
            // HTML 模板处理
            new HtmlWebpackPlugin({
                template: './src/index.html', 
                filename: 'index.html',
                inject: false,
                minify: isProduction ? true : false
            }),
            new HtmlWebpackPlugin({
                template: './src/local.html', 
                filename: 'local.html',
                inject: false,
                minify: isProduction ? true : false
            }),
            // 复制静态资源
            new CopyWebpackPlugin({
                patterns: [
                //复制app.css
                {
                    from:'./src/app.css',
                    to:'app.css'
                },
                //复制index.js
                {
                    from:'./src/index.js',
                    to:'index.js'
                },
                {
                    from:'./src/local.js',
                    to:'local.js'
                },
                // 复制 vendor 目录下的第三方库
                { 
                    from: 'vendor', 
                    to: 'vendor',
                    filter: (resourcePath) => !resourcePath.endsWith('.DS_Store')
                },
                // 复制 public 目录（供本地模型加载）
                { 
                    from: 'public', 
                    to: 'public',
                },
                // 复制 favicon
                { 
                    from: './vendor/NIVIOBIM-GraphicsEngine-SDK/favicon.ico', 
                    to: 'favicon.ico' 
                },
                ]
            }),
        ]
    }

}
