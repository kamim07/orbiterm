# Orbiterm

小さな宇宙飛行士と一緒にコードを書くための Windows Terminal 背景ツール。

![右側に浮かぶ宇宙飛行士と環のある惑星](orbit.gif)

入力が始まる左側の星を暗くし、宇宙飛行士の動きを右側に寄せました。右上に流れ星が現れたら、宇宙飛行士の手元に注目してみてください。

約14秒で一周する GIF です。背景の描画は Windows Terminal に任せるため、常駐プロセスやキー入力の監視はありません。以前のバージョンを使っている場合は、`git pull` のあとに `node orbit.js drift` で更新できます。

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
| `node orbit.js drift` | 星空を漂う GIF、46% |
| `node orbit.js focus` | 静止画、26% |
| `node orbit.js drift 0.35` | 不透明度を指定（0〜1） |
| `node orbit.js restore` | 初回適用前の背景に戻す |

長いログが宇宙飛行士に重なるときは不透明度を下げてください。ウィンドウの縦横比で見える範囲が変わります。反映されない場合は新しいタブで確認してください。

## push で宇宙図鑑を集める

```powershell
node orbit.js demo      # 10種類をプレビュー。送信も記録もしません
node orbit.js push      # 実際に git push を実行
node orbit.js atlas     # 発見済みの天体と宇宙人
```

別のプロジェクトから使うときは、そのフォルダで `node C:\path\to\orbiterm\orbit.js push origin main` のように実行します。Orbiterm リポジトリ内で短く呼び出すには `git config --local alias.orbit "!node ./orbit.js push"` を一度実行し、以後は `git orbit` を使えます。

ブランチやタグの更新に成功すると、端末の最下行を約0.7秒間、ランダムな天体や宇宙人が横切ります。新発見とレアな出会いは1行残ります。色と絵文字の表示は端末に依存します。

| 出会い | 確率 |
| --- | --- |
| 水色・紫・緑・青の流れ星 | 22%・18%・15%・12% |
| 赤い隕石・双子星 | 10%・8% |
| 宇宙人 | 6% |
| 金色の隕石 | 5% |
| ピクセル宇宙人 | 3% |
| 王冠をつけた宇宙人 | 1% |

図鑑は `%LOCALAPPDATA%\Orbiterm\sky.bin` に発見フラグだけを2バイトで保存します。通常の `git push`、更新なし、失敗、削除のみ、`--dry-run`、CI、出力のリダイレクト時には演出も記録もありません。Git フックは変更しません。

## 軽量化

480×270、120フレームのGIFに共通の色テーブルを使い、前のフレームと同じ画素を透明にして差分を保存します。制作PCでの生成時の単回比較では、同じ演出を含む960×540版からファイル容量が581,610→83,849バイト、Pythonのピークワーキングセットが329→23 MiB、生成時間が10.3→1.3秒になりました。再生中の端末のメモリ使用量は未測定です。

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。復元時はこの4項目を戻し、保存した JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

`node --test` で一時ファイルを使って切り替えと復元を検証できます。描画を変える場合は Python と Pillow（制作時は 13.0.0）を用意して `python render.py` で画像を再生成します。
