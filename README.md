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

## 設定と復元

Windows Terminal の設定画面を閉じてから実行してください。対象は `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json` の `profiles.defaults` です。個別に背景を指定しているプロファイルではそちらが優先されます。

画像パス、不透明度、配置、拡大方法の4項目を同じ階層の `Orbiterm/original.json` に初回のみ保存し、画像もこのフォルダにコピーします。復元時はこの4項目を戻し、保存した JSON を削除します。元の画像は元の場所に残してください。JSONC の編集で周囲の空白が変わることがあります。

## 開発

`node --test` で一時ファイルを使って切り替えと復元を検証できます。描画を変える場合は Python と Pillow（制作時は 13.0.0）を用意して `python render.py` で画像を再生成します。
