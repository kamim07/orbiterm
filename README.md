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

[配布版 ZIP](https://github.com/kamim07/orbiterm/releases/download/v0.4.0/orbiterm-0.4.0-windows.zip) を展開し、フォルダ内で `.\orbiterm.cmd demo push` を実行します。依存ライブラリを同梱しているため npm の操作は不要です。以下の `node orbit.js` はすべて `.\orbiterm.cmd` でも実行できます。

Git から使う場合は次の手順で準備します。

```powershell
git clone https://github.com/kamim07/orbiterm.git
cd orbiterm
npm.cmd ci --ignore-scripts
node orbit.js demo push
```

## ターミナルで演出を試す

`demo push` では、UFO が約2秒かけて画面を右から左へ横切ります。Git の送信や背景設定の変更はありません。ブラウザも開きません。

```powershell
.\orbiterm.cmd demo push
.\orbiterm.cmd demo commit
.\orbiterm.cmd events
.\orbiterm.cmd demo 11
```

デモ中だけ端末の画面が切り替わり、終了時または Ctrl+C で元の表示に戻ります。[Windows Terminal 1.22 以降](https://devblogs.microsoft.com/commandline/windows-terminal-preview-1-23-release/) では SIXEL で画像を描画します。何も見えない場合は `.\orbiterm.cmd demo push --blocks` でカラーのブロック文字を使えます。出力をファイルやパイプに渡すと再生できません。

## 背景を設定する

`.\orbiterm.cmd classic` で宇宙飛行士を表示します。背景をブラウザで見比べたい場合だけ `.\orbiterm.cmd preview` を使います。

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
| `orbiterm quiet on` / `orbiterm quiet off` | commit・push・test の演出を停止 / 再開 |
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
- `$env:ORBITERM_QUIET = '1'` で、現在のシェルから実行する commit・push・test の演出を止めます。解除は `Remove-Item Env:ORBITERM_QUIET` です。

## Git でドット絵のアニメーションを再生する

Windows Terminal の PowerShell 用です。展開先で一度だけ次のコマンドを実行し、新しいタブを開きます。

```powershell
.\orbiterm.cmd auto on
```

いつもの `git commit` が成功すると小さな星が約0.72秒光り、`git push` が成功すると流れ星や宇宙人が約1.92秒現れます。クリックを通す透過ウィンドウに描画し、再生終了またはウィンドウ切り替えで閉じます。表示位置はターミナルのウィンドウ全体を基準とします。分割ペインを個別に追跡しません。

| コマンド | 動作 |
| --- | --- |
| `orbiterm auto status` | PowerShell ごとの有効化状態を表示 |
| `orbiterm auto off` | プロファイルに追加した部分を解除。新しいタブで反映 |
| `orbiterm demo commit` | 星の演出だけを試す |
| `orbiterm demo push` | 実際の送信なしで UFO の演出を試す（demo 7 と同じ） |
| `orbiterm demo push --blocks` | ブロック文字で UFO を再生 |
| `orbiterm demo 7` | UFO が横切る演出だけを試す |
| `orbiterm events` | 演出一覧 |
| `orbiterm test` | Node.js のテストが成功すると隕石を撃破 |

**仕組みと制限**

`demo` は端末内で直接再生します。通常の Git 操作では、入力を続けられるように前面の Windows Terminal にだけ演出を重ねます。演出中もコマンド出力はそのまま読めます。

- `auto on` は .NET Framework の C# コンパイラで描画プログラムをローカルに作成し、画像とともに `%LOCALAPPDATA%\Orbiterm` に配置します。Windows PowerShell と PowerShell 7 のユーザー用 Microsoft.PowerShell_profile.ps1 に読み込み部分を追加します。プロファイルを許可した環境で使ってください。アップデート時も `auto on` を実行します。
- 直前のコマンドを PowerShell のセッション履歴から確認し、終了コードが0でプロンプトに戻ったときに再生します。プログラムには commit または push の種別だけを渡します。コマンドや操作結果をファイルに記録しません。旧版の図鑑・惑星ファイルは読み書きしません。
- 自動検出は直接実行した単独の `git commit` と `git push` が対象です。パイプ、リダイレクト、複合コマンド、CI、`--dry-run`、`--quiet`、プロファイルを読み込まないシェルは対象外です。通常の push は更新なしで正常終了しても再生します。更新時だけ表示したい場合は `orbiterm push` を使えます。
- Git のフック、エイリアス、実行ファイルは変更しません。背景はそのままループします。図鑑や惑星のカウント、操作ログ、常駐監視はありません。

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

15種類目の Bug hunter はテスト成功時の演出です。演出画像は `python effects.py` で再生成できます。

## 軽量化

Dots は [Kurage Aquarium](https://github.com/Hosi121/kurage-aquarium) の点描表現を参考にしたオリジナルの宇宙風景です。4ピクセル間隔で光を置き、動いた範囲の差分だけを記録します。14.4秒で一周し、240ミリ秒ごとに更新します。大きな画面で輪郭を見たいときにおすすめです。

同梱のファイルは Classic が225,353バイト、Dots が148,597バイト、Smooth が221,843バイト、Drift が83,523バイト、Lite が2,833バイト、Focus が11,141バイトです。キャラクター3種は各約103〜131 KiBで、Dots と同じ解像度と再生時間です。Lite は星の瞬きとケーブルの動きを省き、600ミリ秒ごとに更新します。拡大すると粗く見えます。ファイル容量と再生時のメモリ使用量は比例しません。

同じ設定と画像をもう一度適用した場合は書き込みを省きます。push の出力はまとめて保持せず、そのまま端末に送ります。

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。個別のプロファイルには GUID（ない場合は名前）に基づく別のバックアップを使います。復元時はこの4項目を戻し、対応する保存済み JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

`node --test` で一時ファイルを使って切り替えと復元を検証できます。Python と Pillow（制作時は 13.0.0）で `python dots.py` を実行すると点描の5種類を、`python render.py` で残りの画像を生成できます。配布用の Dots、Drift、Lite には追加で Gifsicle 1.100 の `-O3 --careful` を適用しています。例として `gifsicle -O3 --careful -b dots.gif orbit.gif lite.gif` を使えます。背景を利用するだけならこれらのツールは不要です。
