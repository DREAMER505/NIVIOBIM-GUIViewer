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
            index:'./index.js',
            local:'./local.js'
        },
        context: __dirname,
        output: {
            path: path.join(__dirname,'sdk'),
            filename: (pathData)=>{
                console.log(`当前打包模块-${pathData.chunk.name}`);
                return `${pathData.chunk.name}@v${version}.js`;
            },
            clean: {
                // SDK 是独立子仓库，清理构建产物时保留 Git 元数据和仓库说明。
                keep: (asset) => [
                    '.git',
                    '.gitignore',
                    'README.md',
                    'README_EN.md',
                    'favicon.ico',
                    'public/images/weichat.JPG',
                ].includes(asset),
            },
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
            splitChunks:false,
            runtimeChunk: false,
            chunkIds: 'named',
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
                    exclude: [/index\.html$/, /local\.html$/],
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
                template: 'index.html', 
                filename: 'index.html',
                inject: false,
                minify: isProduction ? true : false,
                templateParameters: {
                    version: version, // 将版本号传递给模板
                },
            }),
            new HtmlWebpackPlugin({
                template: 'local.html', 
                filename: 'local.html',
                inject: false,
                minify: isProduction ? true : false,
                templateParameters: {
                    version: version, // 将版本号传递给模板
                },
            }),
            // 复制静态资源
            new CopyWebpackPlugin({
                patterns: [
                //复制app.css
                {
                    from:'app.css',
                    to:'app.css'
                },
                // 复制 vendor 目录下的第三方库
                { 
                    from: 'vendor', 
                    to: 'vendor',
                    filter: (resourcePath) => {
                        // 排除特定文件
                        if (resourcePath.endsWith('.gitignore') || 
                            resourcePath.endsWith('.DS_Store')) {
                            return false;
                        }
                        
                        // 排除.git目录及其所有内容
                        if (resourcePath.includes('.git/') || 
                            resourcePath.includes('.git\\')) {
                            return false;
                        }
                        
                        // 排除.git文件（如果有）
                        if (resourcePath.endsWith('.git')) {
                            return false;
                        }
                        
                        return true;
                    },
                },
                // 复制 public 目录（供本地模型加载）
                { 
                    from: 'public/images/', 
                    to: 'public/images/',
                    filter: (resourcePath) => !resourcePath.endsWith('.DS_Store'),
                },
                ]
            }),
        ]
    }

}
