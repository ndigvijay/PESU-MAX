const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    mode: isProduction ? 'production' : 'development',
    devtool: isProduction ? 'source-map' : 'cheap-module-source-map',

    entry: {
      background: path.resolve(__dirname, 'src/background/background.js'),
      content: path.resolve(__dirname, 'src/content/contentScript.jsx'),
      'content/startPage': {
        import: path.resolve(__dirname, 'src/content/startPage/documentStart.js'),
        filename: 'content/startPage.js'
      },
      'content/startPageMain': {
        import: path.resolve(__dirname, 'src/content/startPage/mainWorld.js'),
        filename: 'content/startPageMain.js'
      },
      'content/backNavigation': {
        import: path.resolve(__dirname, 'src/content/backNavigation/documentStart.js'),
        filename: 'content/backNavigation.js'
      },
      'content/backNavigationMain': {
        import: path.resolve(__dirname, 'src/content/backNavigation/mainWorld.js'),
        filename: 'content/backNavigationMain.js'
      },
      'content/materialTypeFollow': {
        import: path.resolve(__dirname, 'src/content/materialTypeFollow/documentStart.js'),
        filename: 'content/materialTypeFollow.js'
      },
      'content/materialTypeFollowMain': {
        import: path.resolve(__dirname, 'src/content/materialTypeFollow/mainWorld.js'),
        filename: 'content/materialTypeFollowMain.js'
      },
      'content/csrfSyncMain': {
        import: path.resolve(__dirname, 'src/content/csrfSync/mainWorld.js'),
        filename: 'content/csrfSyncMain.js'
      },
      'content/hideTopBarStart': {
        import: path.resolve(__dirname, 'src/content/hideTopBarStart.js'),
        filename: 'content/hideTopBarStart.js'
      },
      'content/sideMenuStateStart': {
        import: path.resolve(__dirname, 'src/content/sideMenuStateStart.js'),
        filename: 'content/sideMenuStateStart.js'
      },
      'content/sideMenuDockStart': {
        import: path.resolve(__dirname, 'src/content/sideMenuDockStart.js'),
        filename: 'content/sideMenuDockStart.js'
      },
      'content/themeStart': {
        import: path.resolve(__dirname, 'src/content/theme/documentStart.js'),
        filename: 'content/themeStart.js'
      },
      popup: path.resolve(__dirname, 'src/popup/popup.jsx'),
      options: path.resolve(__dirname, 'src/options/Options.jsx')
    },

    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name]/[name].js',
      clean: true,
      publicPath: '/'
    },

    optimization: {
      minimize: isProduction,
      minimizer: [
        new TerserPlugin({
          terserOptions: {
            format: { comments: false },
          },
          extractComments: false,
        }),
      ],
      // CRITICAL: Disable ALL code splitting for Chrome Extension MV3
      splitChunks: false,
      runtimeChunk: false,
    },

    module: {
      rules: [
        {
          test: /\.(js|jsx)$/,
          exclude: /node_modules/,
          use: {
            loader: 'babel-loader',
            options: {
              presets: [
                ['@babel/preset-env', {
                  targets: { chrome: '88' },
                  modules: false
                }],
                ['@babel/preset-react', {
                  runtime: 'automatic'
                }]
              ]
            }
          }
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader']
        },
        {
          test: /\.(png|jpg|jpeg|gif|svg)$/,
          type: 'asset/resource',
          generator: {
            filename: 'icons/[name][ext]'
          }
        }
      ]
    },

    resolve: {
      extensions: ['.js', '.jsx', '.json'],
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@frontend': path.resolve(__dirname, 'frontend')
      }
    },

    plugins: [
      new HtmlWebpackPlugin({
        template: './src/popup/index.html',
        filename: 'src/popup/index.html',
        chunks: ['popup'],
        inject: 'body',
        scriptLoading: 'blocking'
      }),
      new HtmlWebpackPlugin({
        template: './src/options/index.html',
        filename: 'src/options/index.html',
        chunks: ['options'],
        inject: 'body',
        scriptLoading: 'blocking'
      }),
      new CopyPlugin({
        patterns: [
          {
            from: 'manifest.json',
            to: 'manifest.json'
          },
          {
            from: 'public/content/hideTopBar.css',
            to: 'content/hideTopBar.css'
          },
          {
            from: 'public/content/sideMenuState.css',
            to: 'content/sideMenuState.css'
          },
          {
            from: 'public/content/sideMenuDock.css',
            to: 'content/sideMenuDock.css'
          },
          {
            from: 'public/content/themeTokens.css',
            to: 'content/themeTokens.css'
          },
          {
            from: 'public/content/theme.css',
            to: 'content/theme.css'
          },
          {
            from: 'public/content/themeDark.css',
            to: 'content/themeDark.css'
          },
          {
            from: 'public/content/loginRedesign.css',
            to: 'content/loginRedesign.css'
          },
          {
            from: 'public/content/menuIcons.css',
            to: 'content/menuIcons.css'
          },
          {
            from: 'public/content/materialTable.css',
            to: 'content/materialTable.css'
          },
          {
            from: 'public/popup/popup.css',
            to: 'popup/popup.css'
          },
          {
            from: 'public/icons/pesu-logo-dark.png',
            to: 'icons/pesu-logo-dark.png'
          },
          {
            from: 'public/icons/pesu-max-mark-light.svg',
            to: 'icons/pesu-max-mark-light.svg'
          },
          {
            from: 'public/icons/pesu-max-mark-dark.svg',
            to: 'icons/pesu-max-mark-dark.svg'
          },
          {
            from: 'public/icons/icon16.png',
            to: 'icons/icon16.png'
          },
          {
            from: 'public/icons/icon48.png',
            to: 'icons/icon48.png'
          },
          {
            from: 'public/icons/icon128.png',
            to: 'icons/icon128.png'
          },
          {
            from: 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf',
            to: 'fonts/DejaVuSans.ttf'
          },
          {
            from: 'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf',
            to: 'fonts/DejaVuSans-Bold.ttf'
          },
          {
            from: 'node_modules/dejavu-fonts-ttf/LICENSE',
            to: 'fonts/DejaVu-LICENSE.txt'
          }
        ]
      })
    ],

    externals: {
      chrome: 'chrome'
    }
  };
};
