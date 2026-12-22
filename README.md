# Orbiterm

小さな宇宙飛行士と一緒にコードを書くための Windows Terminal 背景ツール。

![細かな光の点で描いた宇宙飛行士と環のある惑星](dots.gif)

入力が始まる左側の星を暗くし、宇宙飛行士の動きを右側に寄せました。右上に流れ星が現れたら、宇宙飛行士の手元に注目してみてください。

約14秒で一周する GIF です。背景の描画は Windows Terminal に任せるため、常駐プロセスやキー入力の監視はありません。以前のバージョンを使っている場合は、`git pull` のあとに `node orbit.js dots` で新しい背景を試せます。

## まずは試す

Windows Terminal 安定版（Microsoft Store 版）と Node.js 18 以上を使います。ダーク配色を想定しています。

```powershell
git clone https://github.com/kamim07/orbiterm.git
cd orbiterm
npm.cmd ci --ignore-scripts
node orbit.js preview
```

ブラウザで不透明度を調整し、表示されたコマンドを実行してください。プレビューだけならダウンロード後に `preview.html` を直接開けます。

| コマンド | 動作 |
| --- | --- |
| `node orbit.js dots` | 細かな点で描く星空。1280×720、60コマ、65% |
| `node orbit.js drift` | 滑らかなドット絵。480×270、120コマ、46% |
| `node orbit.js lite` | 小さな画面向け。128×72、24コマ、46% |
| `node orbit.js focus` | 静止画、26% |
| `node orbit.js drift 0.35` | 不透明度を指定（0〜1） |
| `node orbit.js restore` | 初回適用前の背景に戻す |

長いログが宇宙飛行士に重なるときは不透明度を下げてください。ウィンドウの縦横比で見える範囲が変わります。反映されない場合は新しいタブで確認してください。

## push で宇宙図鑑を集める

```powershell
node orbit.js demo      # 全15種類をプレビュー。送信も記録もしません
node orbit.js push      # 実際に git push を実行
node orbit.js atlas     # 発見済みの天体と宇宙人
node orbit.js planet    # 今のリポジトリの惑星と成長段階
node orbit.js test      # node --test が成功すると隕石を撃破
```

別のプロジェクトから使うときは、そのフォルダで `node C:\path\to\orbiterm\orbit.js push origin main` のように実行します。Orbiterm リポジトリ内で短く呼び出すには `git config --local alias.orbit "!node ./orbit.js push"` を一度実行し、以後は `git orbit` を使えます。

ブランチやタグの更新に成功すると、端末の最下行を約0.7秒間、ランダムな天体や宇宙人が横切ります。新発見とレアな出会いは1行残ります。色と絵文字の表示は端末に依存します。

| 出会い | 確率 |
| --- | --- |
| 水色・紫・緑・青の流れ星 | 16.9%（深夜13.9%）・18%・15%・12% |
| 赤い隕石・双子星 | 10%・8% |
| 宇宙人 | 6% |
| 金色の隕石 | 5% |
| ピクセル宇宙人 | 3% |
| 王冠をつけた宇宙人 | 1% |
| ブラックホール | 0.1% |
| UFOの大群 | 2% |
| 宇宙人からのメッセージ | 3% |
| 宇宙猫 | 現地時刻の0時以上5時未満のみ3% |

15種類目の Bug hunter は `node orbit.js test` 専用です。Node.js の標準テストランナーを使い、引数は `node --test` に渡します。push やテストの演出は端末の最下行に表示します。背景の GIF は独立してループします。

対話端末で演出付きの push が成功すると、更新された参照の数にかかわらず惑星が1回成長します。1回で探査基地、5回でドーム都市、15回で軌道港、50回で宇宙文明に到達します。共有 Git ディレクトリのパスから惑星を決め、パスのハッシュの先頭16桁をファイル名に使います。移動や別の場所へのクローンで新しい惑星になります。記録は `%LOCALAPPDATA%\Orbiterm` に惑星ごとに4バイトです。

図鑑は `%LOCALAPPDATA%\Orbiterm\sky.bin` に発見フラグだけを2バイトで保存します。通常の `git push`、更新なし、失敗、削除のみ、`--dry-run`、CI、出力のリダイレクト時には演出も記録もありません。Git フックは変更しません。

## 軽量化

Dots は [Kurage Aquarium](https://github.com/Hosi121/kurage-aquarium) の点描表現を参考にしたオリジナルの宇宙風景です。4ピクセル間隔で光を置き、動いた範囲の差分だけを記録します。14.4秒で一周し、240ミリ秒ごとに更新します。大きな画面で輪郭を見たいときにおすすめです。

同梱のファイルは Dots が148,597バイト、Drift が83,523バイト、Lite が2,833バイト、Focus が11,141バイトです。Lite は星の瞬きとケーブルの動きを省き、600ミリ秒ごとに更新します。拡大すると粗く見えます。ファイル容量と再生時のメモリ使用量は比例しません。

同じ設定と画像をもう一度適用した場合は書き込みを省きます。push の出力はまとめて保持せず、そのまま端末に送ります。

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。復元時はこの4項目を戻し、保存した JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

`node --test` で一時ファイルを使って切り替えと復元を検証できます。Python と Pillow（制作時は 13.0.0）で `python dots.py` を実行すると Dots を、`python render.py` で残りの画像を生成できます。配布用の GIF には追加で Gifsicle 1.100 の `-O3 --careful` を適用しています。例として `gifsicle -O3 --careful -b dots.gif orbit.gif lite.gif` を使えます。背景を利用するだけならこれらのツールは不要です。
