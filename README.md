10ホールズハーモニカの楽譜のキーを変更する

## Env
- bun
- typescript

## Term
- harmonica
- key
  - C, D, E, F, G, A, B
- pitch [Hz]
- note
  - C, D, ...
  - <-> pitch
- hole
  - 1, 2, 3, ..., 10
- direction
  - blow
  - draw
- 演奏指示(plat)
  - 4, 4-, ...

## 楽譜（演奏指示）の書き方

- Blowはなにも付けない
- Drawに「-」を付ける

## Design

C-Key楽譜をF-Keyへ変換する流れ

- 楽譜datを読み取る
```dat
Key: C
4 5 5-  4 5 5
4 5 6  4 5 5
```
- 演奏指示を抽出する
  - ユニークに
```ts
["4", "5", "5-", "6"]
```
- 演奏指示をPitchに変換
```ts
["C4", "E4", "F4", "G4"]
```
- 同じPitchのSpecを取得
```ts
[
  "C4": { key: "F", position: 3, direction: 0 }},
  "E4": { key: "F", position: 3, direction: 1 }},
  "F4": { key: "F", position: 4, direction: 0 }},
  "G4": { key: "F", position: 4, direction: 1 }},
]
```
- 楽譜を置換
```
Key: F
3 3- 4  3 3- 3-
3 3- 4-  3 3- 3-
```
