# Orbiterm

宇宙飛行士や宇宙猫と一緒にコードを書くための Windows Terminal 背景ツール。

![初代の宇宙飛行士と環のある惑星](classic.gif)

入力が始まる左側の星を暗くし、宇宙飛行士の動きを右側に寄せました。右上に流れ星が現れたら、宇宙飛行士の手元に注目してみてください。

約14秒で一周する GIF です。背景の描画は Windows Terminal に任せるため、常駐プロセスやキー入力の監視はありません。以前のバージョンを使っている場合は、`git pull` のあとに `node orbit.js classic` で新しい背景を試せます。

## キャラクターを選ぶ

| 宇宙猫 | 探査ロボ | UFO |
| --- | --- | --- |
| [![流れ星と遊ぶ猫](cat.gif)](cat.gif) | [![鉱石を調べるロボ](rover.gif)](rover.gif) | [![荷物を運ぶUFO](ufo.gif)](ufo.gif) |
| しっぽを揺らして星にタッチ | 光線で鉱石をスキャン | ビームで小包を運搬 |

[Releases](https://github.com/kamim07/orbiterm/releases/latest) から好きな画像だけをダウンロードして、端末の背景に直接指定することもできます。

## まずは試す

Windows Terminal 安定版（Microsoft Store 版）と Node.js 18 以上を使います。ダーク配色を想定しています。

[配布版 ZIP](https://github.com/kamim07/orbiterm/releases/download/v0.2.1/orbiterm-0.2.1-windows.zip) を展開し、フォルダ内で `.\orbiterm.cmd preview` を実行します。依存ライブラリを同梱しているため npm の操作は不要です。以下の `node orbit.js` はすべて `.\orbiterm.cmd` でも実行できます。

Git から使う場合は次の手順で準備します。

```powershell
git clone https://github.com/kamim07/orbiterm.git
cd orbiterm
npm.cmd ci --ignore-scripts
node orbit.js preview
```

ブラウザで不透明度を調整し、表示されたコマンドを実行してください。プレビューだけならダウンロード後に `preview.html` を直接開けます。

| コマンド | 動作 |
| --- | --- |
| `node orbit.js classic` | 初代の宇宙飛行士。960×540、120コマ、46% |
| `node orbit.js dots` | 細かな点で描く星空。1280×720、60コマ、65% |
| `node orbit.js smooth` | Dots の各コマの間に新たなポーズを入れた120コマ版 |
| `node orbit.js cat` | 流れ星にじゃれる宇宙猫 |
| `node orbit.js rover` | 鉱石を調べる探査ロボ |
| `node orbit.js ufo` | 小包をビームで引き上げるUFO |
| `node orbit.js random` | 上の6種類から現在の背景を除いて1つ選択 |
| `node orbit.js drift` | 滑らかなドット絵。480×270、120コマ、46% |
| `node orbit.js lite` | 小さな画面向け。128×72、24コマ、46% |
| `node orbit.js focus` | 静止画、26% |
| `node orbit.js drift 0.35` | 不透明度を指定（0〜1） |
| `node orbit.js restore` | 初回適用前の背景に戻す |

長いログが宇宙飛行士に重なるときは不透明度を下げてください。ウィンドウの縦横比で見える範囲が変わります。反映されない場合は新しいタブで確認してください。

## コマンドだけで操作する

プレビューは任意です。展開先で `.\orbiterm.cmd help` を実行すると一覧を表示します。展開先をユーザーの PATH に追加すると、他のプロジェクトでも `orbiterm` と入力できます。

| コマンド例 | 動作 |
| --- | --- |
| `orbiterm list` / `orbiterm status` | 背景一覧 / 現在の設定 |
| `orbiterm next` / `orbiterm prev` | 次 / 前の背景 |
| `orbiterm opacity 0.4` | 今の背景の不透明度だけを40%に変更 |
| `orbiterm events` / `orbiterm demo 11` | 演出番号一覧 / ブラックホールを試す |
| `orbiterm quiet on` / `orbiterm quiet off` | commit・push・test の演出と記録を停止 / 再開 |
| `orbiterm quiet` | 静音設定を確認 |

静音設定は端末を閉じても保持します。背景も止めるには `orbiterm focus` を使います。通常の Git やテスト実行には影響しません。

## 仕事用の設定を分ける

下の例では Windows PowerShell だけを静止画にします。最初に `status` で実際の名前を確認し、同名のプロファイルがあるときは GUID を指定してください。

```powershell
.\orbiterm.cmd status
.\orbiterm.cmd focus 0.18 --profile "Windows PowerShell" --dry-run
.\orbiterm.cmd focus 0.18 --profile "Windows PowerShell"
.\orbiterm.cmd restore --profile "Windows PowerShell"
```

- `--dry-run` は変更前後の4項目を表示し、画像やバックアップを含め書き込みを行いません。push の引数は Git に直接渡ります。
- `list --json` でモード一覧、`status --json` で設定と復元データの有無を取得できます。`status --profile "名前"` は明示的に指定された値だけを表示します。継承中は `before` が空の場合があります。
- `--settings "C:\path\to\settings.json"` で対象を変更できます。設定には `profiles.defaults` が必要です。設定の変更・照会では `--json` を付けると成功時は標準出力、エラー時は標準エラーにJSONを返します。
- `$env:ORBITERM_QUIET = '1'` で、現在のシェルから実行する commit・push・test の演出と図鑑・惑星の記録を止めます。解除は `Remove-Item Env:ORBITERM_QUIET` です。

## commit の小さな星

`orbiterm demo commit` で星だけを試せます。`orbiterm commit -m "メッセージ"` は実際に Git へコミットします。成功したら約0.18秒だけ星が光り、消えます。図鑑や惑星の記録は増えません。通常の `git commit` や Git フックに変更はありません。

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

同梱のファイルは Classic が225,353バイト、Dots が148,597バイト、Smooth が221,843バイト、Drift が83,523バイト、Lite が2,833バイト、Focus が11,141バイトです。キャラクター3種は各約103〜131 KiBで、Dots と同じ解像度と再生時間です。Lite は星の瞬きとケーブルの動きを省き、600ミリ秒ごとに更新します。拡大すると粗く見えます。ファイル容量と再生時のメモリ使用量は比例しません。

同じ設定と画像をもう一度適用した場合は書き込みを省きます。push の出力はまとめて保持せず、そのまま端末に送ります。

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。個別のプロファイルには GUID（ない場合は名前）に基づく別のバックアップを使います。復元時はこの4項目を戻し、対応する保存済み JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

`node --test` で一時ファイルを使って切り替えと復元を検証できます。Python と Pillow（制作時は 13.0.0）で `python dots.py` を実行すると点描の5種類を、`python render.py` で残りの画像を生成できます。配布用の Dots、Drift、Lite には追加で Gifsicle 1.100 の `-O3 --careful` を適用しています。例として `gifsicle -O3 --careful -b dots.gif orbit.gif lite.gif` を使えます。背景を利用するだけならこれらのツールは不要です。
