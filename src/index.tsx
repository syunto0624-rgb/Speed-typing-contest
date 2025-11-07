import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Serve static files
app.use('/static/*', serveStatic({ root: './' }))

// Main page
app.get('/', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>早撃ち対決ゲーム</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
        <style>
            @keyframes pulse-ring {
                0% { transform: scale(1); opacity: 1; }
                100% { transform: scale(1.5); opacity: 0; }
            }
            .pulse-ring {
                animation: pulse-ring 1s ease-out infinite;
            }
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-10px); }
                75% { transform: translateX(10px); }
            }
            .shake {
                animation: shake 0.3s ease-in-out;
            }
            @keyframes draw {
                0% { transform: scale(1); }
                50% { transform: scale(1.1); }
                100% { transform: scale(1); }
            }
            .draw-signal {
                animation: draw 0.3s ease-in-out;
            }
            .pixel-font {
                font-family: 'Courier New', monospace;
                letter-spacing: 2px;
            }
        </style>
    </head>
    <body class="bg-gradient-to-br from-amber-100 to-orange-200 min-h-screen flex items-center justify-center p-4">
        <div class="max-w-4xl w-full">
            <!-- Title -->
            <div class="text-center mb-8">
                <h1 class="text-5xl font-bold text-amber-900 mb-2 pixel-font">
                    <i class="fas fa-gun mr-3"></i>
                    早撃ち対決
                    <i class="fas fa-gun ml-3"></i>
                </h1>
                <p class="text-amber-800">合図が出たらスペースキーを押せ！</p>
            </div>

            <!-- Game Container -->
            <div class="bg-white rounded-2xl shadow-2xl p-8 mb-6">
                <!-- Difficulty Selection -->
                <div id="difficulty-screen" class="text-center">
                    <h2 class="text-3xl font-bold text-gray-800 mb-6">難易度を選択</h2>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <button onclick="selectDifficulty('easy')" 
                                class="bg-green-500 hover:bg-green-600 text-white font-bold py-8 px-6 rounded-xl transform transition hover:scale-105">
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <div class="text-2xl">初級</div>
                            <div class="text-sm mt-2 opacity-90">反応時間: 0.3-0.6秒</div>
                        </button>
                        <button onclick="selectDifficulty('medium')" 
                                class="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-8 px-6 rounded-xl transform transition hover:scale-105">
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <div class="text-2xl">中級</div>
                            <div class="text-sm mt-2 opacity-90">反応時間: 0.2-0.5秒</div>
                        </button>
                        <button onclick="selectDifficulty('hard')" 
                                class="bg-red-500 hover:bg-red-600 text-white font-bold py-8 px-6 rounded-xl transform transition hover:scale-105">
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <i class="fas fa-star text-3xl mb-2"></i>
                            <div class="text-2xl">上級</div>
                            <div class="text-sm mt-2 opacity-90">反応時間: 0.1-0.4秒</div>
                        </button>
                    </div>
                </div>

                <!-- Game Screen -->
                <div id="game-screen" class="hidden">
                    <!-- Status Display -->
                    <div class="grid grid-cols-3 gap-4 mb-8">
                        <!-- Player Stats -->
                        <div class="bg-blue-100 p-4 rounded-xl text-center">
                            <div class="text-sm text-blue-600 font-semibold">あなた</div>
                            <div class="text-3xl font-bold text-blue-800 mt-2">
                                <i class="fas fa-user"></i>
                            </div>
                            <div id="player-wins" class="text-2xl font-bold text-blue-900 mt-2">0勝</div>
                        </div>

                        <!-- Difficulty Display -->
                        <div class="bg-gray-100 p-4 rounded-xl text-center flex flex-col justify-center">
                            <div id="difficulty-display" class="text-2xl font-bold text-gray-800"></div>
                            <button onclick="backToMenu()" class="mt-2 text-sm text-gray-600 hover:text-gray-800">
                                <i class="fas fa-arrow-left mr-1"></i>戻る
                            </button>
                        </div>

                        <!-- NPC Stats -->
                        <div class="bg-red-100 p-4 rounded-xl text-center">
                            <div class="text-sm text-red-600 font-semibold">NPC</div>
                            <div class="text-3xl font-bold text-red-800 mt-2">
                                <i class="fas fa-robot"></i>
                            </div>
                            <div id="npc-wins" class="text-2xl font-bold text-red-900 mt-2">0勝</div>
                        </div>
                    </div>

                    <!-- Battle Arena -->
                    <div class="relative bg-gradient-to-b from-amber-50 to-amber-100 rounded-xl p-12 mb-6 min-h-[300px] flex flex-col justify-center items-center border-4 border-amber-300">
                        <!-- Status Message -->
                        <div id="status-message" class="text-center mb-8">
                            <p class="text-2xl font-bold text-gray-800 pixel-font">準備はいいか？</p>
                            <p class="text-gray-600 mt-2">スペースキーを押してスタート</p>
                        </div>

                        <!-- Draw Signal -->
                        <div id="draw-signal" class="hidden">
                            <div class="relative">
                                <div class="absolute inset-0 bg-red-500 rounded-full pulse-ring"></div>
                                <div class="text-8xl font-bold text-red-600 draw-signal">
                                    <i class="fas fa-exclamation"></i>
                                </div>
                            </div>
                            <p class="text-4xl font-bold text-red-600 mt-4 pixel-font animate-pulse">撃て！</p>
                        </div>

                        <!-- Result Display -->
                        <div id="result-display" class="hidden text-center">
                            <div id="result-icon" class="text-8xl mb-4"></div>
                            <div id="result-text" class="text-4xl font-bold mb-4"></div>
                            <div id="result-time" class="text-xl text-gray-700 mb-2"></div>
                            <div id="result-npc-time" class="text-lg text-gray-600"></div>
                        </div>
                    </div>

                    <!-- Action Button -->
                    <div class="text-center">
                        <button id="action-button" onclick="startRound()" 
                                class="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-4 px-12 rounded-xl text-xl transform transition hover:scale-105 shadow-lg">
                            <i class="fas fa-play mr-2"></i>
                            スタート
                        </button>
                    </div>
                </div>
            </div>

            <!-- Instructions -->
            <div class="bg-white/80 backdrop-blur rounded-xl p-6 text-center">
                <h3 class="font-bold text-gray-800 mb-2">
                    <i class="fas fa-info-circle mr-2"></i>ルール
                </h3>
                <p class="text-gray-700 text-sm">
                    赤い「撃て！」の合図が出たら、できるだけ早くスペースキーを押してください。<br>
                    反応が早い方が勝ちです。フライングは負けになります。
                </p>
            </div>
        </div>

        <script src="/static/game.js"></script>
    </body>
    </html>
  `)
})

export default app
