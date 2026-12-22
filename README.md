# Orbiterm

**コードを書く横で、小さな宇宙飛行士が星空を漂います。**

Windows Terminal 用の軽量な動く背景です。文字が並ぶ左側は暗く、右側には星と小さな相棒を。

![初代の宇宙飛行士と環のある惑星](classic.gif)

右上に流れ星が見えたら、宇宙飛行士の手元に注目してみてください。

背景は Windows Terminal が再生する GIF です。常駐アプリもキー入力の監視もありません。

## キャラクターを選ぶ

| 宇宙猫 | 探査ロボ | UFO |
| --- | --- | --- |
| [![流れ星と遊ぶ猫](cat.gif)](cat.gif) | [![鉱石を調べるロボ](rover.gif)](rover.gif) | [![荷物を運ぶUFO](ufo.gif)](ufo.gif) |
| しっぽを揺らして星にタッチ | 光線で鉱石をスキャン | ビームで小包を運搬 |

[Releases](https://github.com/kamim07/orbiterm/releases/latest) から好きな画像だけをダウンロードして、端末の背景に直接指定することもできます。

## まずは星空にしてみる

Windows Terminal と Node.js 18 以上を用意し、[配布版 ZIP](https://github.com/kamim07/orbiterm/releases/download/v0.4.0/orbiterm-0.4.0-windows.zip) を展開します。フォルダ内で PowerShell を開き、次のコマンドを実行してください。

```powershell
.\orbiterm.cmd classic
```

元の背景に戻すには `.\orbiterm.cmd restore` を使います。下の `node orbit.js` はすべて `.\orbiterm.cmd` に置き換えられます。

## 星空に、ちょっとした遊びを

作業がひと区切りついたとき、いつもと違う何かが星空を横切ることがあります。何に出会えるかは、そのときのお楽しみ。

```powershell
.\orbiterm.cmd auto on
```

新しい PowerShell タブを開くと、Git 操作に合わせた演出が有効になります。解除は `.\orbiterm.cmd auto off` を実行して新しいタブを開くだけです。

<details>
<summary>設定の変更点と、演出だけを試す方法</summary>

`auto on` は Windows PowerShell と PowerShell 7 のユーザープロファイルに読み込み処理を追加し、描画プログラムと画像を `%LOCALAPPDATA%\Orbiterm` に配置します。更新時も同じコマンドを実行してください。

直前の操作を PowerShell のセッション履歴で確認します。Orbiterm は操作ログを保存せず、Git フックも変更しません。

`.\orbiterm.cmd demo push` で、送信せずに端末内で演出を試せます。終了時または Ctrl+C で元の画面に戻ります。表示されない場合は `--blocks` を追加してください。

</details>

## 背景を選ぶ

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
| `orbiterm quiet on` / `orbiterm quiet off` | 自動演出とエラー解説を停止 / 再開 |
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

- `--dry-run` は変更前後の4項目を表示し、画像やバックアップを含め書き込みを行いません。
- `list --json` でモード一覧、`status --json` で設定と復元データの有無を取得できます。`status --profile "名前"` は明示的に指定された値だけを表示します。継承中は `before` が空の場合があります。
- `--settings "C:\path\to\settings.json"` で対象を変更できます。設定には `profiles.defaults` が必要です。設定の変更・照会では `--json` を付けると成功時は標準出力、エラー時は標準エラーにJSONを返します。
- `$env:ORBITERM_QUIET = '1'` で、現在のシェルから実行する自動演出とエラー解説を止めます。解除は `Remove-Item Env:ORBITERM_QUIET` です。

## エラーを猫が説明する

`orbiterm auto on` を有効にした PowerShell では、よくあるエラーの直後に意味と直し方を日本語で表示します。

```
PS C:\dev> gti status
（PowerShell のエラー文）

 /\_/\   「gti」というコマンドが見つからないニャ
( o.o )  直し方: つづりを確認。合っていればインストールと PATH を確認
```

- コマンドやファイルが見つからない、オプションの間違い、`&&` の使用、閉じ忘れ、権限不足など、内蔵の表にある PowerShell のエラーだけを説明します。表にないエラーでは何も表示しません。
- git や npm などの外部コマンドが出すエラーは対象外です。`prompt` からはエラー本文を読めないためです。
- プロンプトに戻ったときに直前のエラーの種類を確認します。AI や通信は使わず、エラーの内容を送信も保存もしません。
- 以前のバージョンから更新した場合は、もう一度 `orbiterm auto on` を実行して新しいタブを開きます。

## 軽量化

Dots は [Kurage Aquarium](https://github.com/Hosi121/kurage-aquarium) の点描表現を参考にしたオリジナルの宇宙風景です。4ピクセル間隔で光を置き、動いた範囲の差分だけを記録します。14.4秒で一周し、240ミリ秒ごとに更新します。大きな画面で輪郭を見たいときにおすすめです。

同梱のファイルは Classic が225,353バイト、Dots が148,597バイト、Smooth が221,843バイト、Drift が83,523バイト、Lite が2,833バイト、Focus が11,141バイトです。キャラクター3種は各約103〜131 KiBで、Dots と同じ解像度と再生時間です。Lite は星の瞬きとケーブルの動きを省き、600ミリ秒ごとに更新します。拡大すると粗く見えます。ファイル容量と再生時のメモリ使用量は比例しません。

同じ設定と画像をもう一度適用した場合は書き込みを省きます。

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。個別のプロファイルには GUID（ない場合は名前）に基づく別のバックアップを使います。復元時はこの4項目を戻し、対応する保存済み JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

```powershell
git clone https://github.com/kamim07/orbiterm.git
cd orbiterm
npm.cmd ci --ignore-scripts
node orbit.js help
```

`node --test` で一時ファイルを使って切り替えと復元を検証できます。Python と Pillow（制作時は 13.0.0）で `python dots.py` を実行すると点描の5種類を、`python render.py` で残りの画像を生成できます。配布用の Dots、Drift、Lite には追加で Gifsicle 1.100 の `-O3 --careful` を適用しています。例として `gifsicle -O3 --careful -b dots.gif orbit.gif lite.gif` を使えます。背景を利用するだけならこれらのツールは不要です。
