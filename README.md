# Orbiterm

**コードを書く横で、小さな宇宙飛行士が星空を漂います。**

Windows Terminal 用の軽量な動く背景です。文字が並ぶ左側は暗く、右側には星と小さな相棒を。

![初代の宇宙飛行士と環のある惑星](classic.gif)

右上に流れ星が見えたら、宇宙飛行士の手元に注目してみてください。

背景は Windows Terminal が再生する GIF です。常駐アプリもキー入力の監視もありません。

[導入方法](#導入方法) · [背景一覧](#背景を選ぶ) · [更新と解除](#更新と解除)

## キャラクターを選ぶ

| 宇宙猫 | 探査ロボ | UFO |
| --- | --- | --- |
| [![流れ星と遊ぶ猫](cat.gif)](cat.gif) | [![鉱石を調べるロボ](rover.gif)](rover.gif) | [![荷物を運ぶUFO](ufo.gif)](ufo.gif) |
| しっぽを揺らして星にタッチ | 光線で鉱石をスキャン | ビームで小包を運搬 |

[Releases](https://github.com/kamim07/orbiterm/releases/latest) から好きな画像だけをダウンロードして、端末の背景に直接指定することもできます。

## 導入方法

### 1. Windows Terminal と Node.js を用意する

[Windows Terminal](https://aka.ms/terminal) の安定版を開き、PowerShell で `node --version` を実行します。Node.js 18.3 以上が必要です。見つからない場合は [Node.js の LTS 版](https://nodejs.org/ja/download) をインストールし、ターミナルを開き直してください。

### 2. ZIP を展開する

[Orbiterm v0.4.3 をダウンロード](https://github.com/kamim07/orbiterm/releases/download/v0.4.3/orbiterm-0.4.3-windows.zip) して「すべて展開」を選びます。配布版には必要なライブラリが入っているので、Git や npm の操作は不要です。

`orbiterm.cmd` があるフォルダを右クリックし、「ターミナルで開く」を選びます。PowerShell で次のコマンドを実行し、`0.4.3` と表示されれば準備完了です。

```powershell
.\orbiterm.cmd --version
```

### 3. 星空を表示する

Windows Terminal の設定画面を閉じて、次のコマンドを実行します。

```powershell
.\orbiterm.cmd classic
```

右側に宇宙飛行士が浮かびます。元の背景に戻すには `.\orbiterm.cmd restore` を使います。最初に変更内容だけ確認する場合は `.\orbiterm.cmd classic --dry-run` を実行してください。

<details>
<summary>どのフォルダでも orbiterm と打てるようにする（任意）</summary>

1. 展開したフォルダを使い続ける場所に置き、`orbiterm.cmd` のあるフォルダの絶対パスをコピーします。
2. Windows のスタートで「環境変数」を検索し、ユーザー環境変数の `Path` →「編集」→「新規」でそのパスを追加します。既存の項目は残してください。
3. Windows Terminal をすべて閉じて開き直し、`orbiterm --version` を実行します。以降は `.\orbiterm.cmd classic` を `orbiterm classic` と短く書けます。

</details>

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

`.\orbiterm.cmd demo push` で、送信せずに端末内で演出を試せます。Windows Terminal ではコマンドやログを残したまま、演出を重ねます。再生中も次のコマンドを入力できます。`--blocks` 指定時や透過表示を利用できない環境では、入力を妨げないよう静止画を1枚だけ出力します。

</details>

## 背景を選ぶ

| コマンド | 動作 |
| --- | --- |
| `.\orbiterm.cmd classic` | 初代の宇宙飛行士。960×540、120コマ、46% |
| `.\orbiterm.cmd dots` | 細かな点で描く星空。1280×720、60コマ、65% |
| `.\orbiterm.cmd smooth` | Dots の各コマの間に新たなポーズを入れた120コマ版 |
| `.\orbiterm.cmd cat` | 流れ星にじゃれる宇宙猫 |
| `.\orbiterm.cmd rover` | 鉱石を調べる探査ロボ |
| `.\orbiterm.cmd ufo` | 小包をビームで引き上げるUFO |
| `.\orbiterm.cmd random` | 上の6種類から現在の背景を除いて1つ選択 |
| `.\orbiterm.cmd drift` | 滑らかなドット絵。480×270、120コマ、46% |
| `.\orbiterm.cmd lite` | 小さな画面向け。128×72、24コマ、46% |
| `.\orbiterm.cmd focus` | 静止画、26% |
| `.\orbiterm.cmd drift 0.35` | 不透明度を指定（0〜1） |
| `.\orbiterm.cmd restore` | 初回適用前の背景に戻す |

長いログが宇宙飛行士に重なるときは不透明度を下げてください。ウィンドウの縦横比で見える範囲が変わります。反映されない場合は新しいタブで確認してください。

## コマンドだけで操作する

プレビューは任意です。展開先で `.\orbiterm.cmd help` を実行すると一覧を表示します。

| コマンド例 | 動作 |
| --- | --- |
| `.\orbiterm.cmd list` / `.\orbiterm.cmd status` | 背景一覧 / 現在の設定 |
| `.\orbiterm.cmd next` / `.\orbiterm.cmd prev` | 次 / 前の背景 |
| `.\orbiterm.cmd opacity 0.4` | 今の背景の不透明度だけを40%に変更 |
| `.\orbiterm.cmd quiet on` / `.\orbiterm.cmd quiet off` | 自動演出とエラー解説を停止 / 再開 |
| `.\orbiterm.cmd quiet` | 静音設定を確認 |

静音設定は端末を閉じても保持します。背景も止めるには `.\orbiterm.cmd focus` を使います。通常の Git やテスト実行には影響しません。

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

`.\orbiterm.cmd auto on` を有効にした PowerShell では、よくあるエラーの直後に意味と直し方を日本語で表示します。

```
PS C:\dev> gti status
（PowerShell のエラー文）

 /\_/\   「gti」というコマンドが見つからないニャ
( o.o )  直し方: つづりを確認。合っていればインストールと PATH を確認
```

- コマンドやファイルが見つからない、オプションの間違い、`&&` の使用、閉じ忘れ、権限不足など、内蔵の表にある PowerShell のエラーだけを説明します。表にないエラーでは何も表示しません。
- 解説と一緒に、宇宙猫がバグに飛びかかる約2.9秒の演出が流れます。続けて失敗したときは、前回の演出から30秒たつまで文字だけです。演出だけ試すには `.\orbiterm.cmd demo error` を使います。
- git や npm などの外部コマンドが出すエラーは対象外です。`prompt` からはエラー本文を読めないためです。
- プロンプトに戻ったときに直前のエラーの種類を確認します。AI や通信は使わず、エラーの内容を送信も保存もしません。
- 以前のバージョンから更新した場合は、もう一度 `.\orbiterm.cmd auto on` を実行して新しいタブを開きます。

## 更新と解除

**更新する**　[最新リリース](https://github.com/kamim07/orbiterm/releases/latest) の `orbiterm-…-windows.zip` を新しいフォルダに展開し、`.\orbiterm.cmd --version` を確認します。Path を登録した場合は登録先を新しいフォルダに変更してください。背景はそのまま使えます。画像も更新する場合は、使っている背景を希望の不透明度で再適用してください。自動演出を有効にしていた場合だけ `.\orbiterm.cmd auto on` を再実行し、新しいタブを開きます。

**利用をやめる**　自動演出を使っていた場合は `.\orbiterm.cmd auto off`、背景を戻すには `.\orbiterm.cmd restore` を実行します。個別に変更したプロファイルは同じ `--profile` を付けて復元してください。その後、追加した Path の項目と展開フォルダを削除できます。自動演出用の画像やプログラムは `%LOCALAPPDATA%\Orbiterm` に残ります。

## うまく動かないとき

| 症状 | 確認すること |
| --- | --- |
| `orbiterm` が見つからない | 展開先で `.\orbiterm.cmd --version` を実行します。別の版が起動する場合は `Get-Command orbiterm -All` で参照先を確認します。 |
| `jsonc-parser` が見つからない | 配布用の Windows ZIP をフォルダごと展開します。GitHub の Source code を使う場合は「開発」の手順が必要です。 |
| 設定ファイルが見つからない | Windows Terminal を一度起動してください。設定の保存先が異なる場合は `--settings` で指定できます。 |
| 背景が変わらない | 新しいタブで確認します。個別の背景がある場合は `.\orbiterm.cmd status` で名前を確認し、`--profile` を指定します。 |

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

`node --test` で一時ファイルを使って切り替えと復元を検証できます。Python と Pillow（制作時は 13.0.0）で `python dots.py` を実行すると点描の5種類を、`python render.py` で残りの画像を生成できます。エラー時の演出は NumPy も入れて `python pounce.py` で生成します。配布用の Dots、Drift、Lite には追加で Gifsicle 1.100 の `-O3 --careful` を適用しています。例として `gifsicle -O3 --careful -b dots.gif orbit.gif lite.gif` を使えます。背景を利用するだけならこれらのツールは不要です。
