# slm-neo

**Write Elegantly. Run Supercharged.**

slm-neoは、HTMLを簡潔に記述できるJavaScript製高速テンプレート言語です。

Rubyの[Slim](http://slim-lang.com/)をJSに移植した[slm](https://github.com/slm-lang/slm)をモダンJS環境へ最適化し、現代的な機能を追加しました。

[**🚀 オンライン・プレイグラウンドで試す！**](https://colus-img.github.io/slm-neo/)

[English](README.md) | [日本語](README.ja.md)

## 特徴

- **エレガントな構文**
	- 複雑なHTMLのネスト構造をインデントによる階層構造でミニマルに可視化。Slim由来のひと目で全体像を把握できる透過的な構文。
- **モダンJavaScript**
	- ESMファースト、ES6+準拠、Deno/Node.js両対応、Async/Awaitサポート
- **ヘルパーパイプライン構文**
	- ヘルパー関数をNunjucksやLiquidに似たパイプライン記法で適用可能
- **安全なゼロ・ディペンデンシー**
	- 実行時のランタイム依存なし、サプライチェーン攻撃のリスクを排除
- **パフォーマンス**
	- 無駄なコードを排除した高速レンダリング

## インストール

GitHubから直接インストールできます

npm:
```bash:npm
npm i colus-img/slm-neo
```

pnpm:
```bash:pnpm
pnpm add github:colus-img/slm-neo
```

Deno:
```javascript:JavaScript
import slm from "https://raw.githubusercontent.com/colus-img/slm-neo/main/lib/slm.js";
```

## 使い方

```javascript
import slm from 'slm-neo';

const src = 'p = await fetchData()'; //レンダリングするslmコード
const model = {
	fetchData: async () => 'Async Content'
};

// renderAsyncを使用
const html = await slm.renderAsync(src, model, options);

console.log(html); // <p>Async Content</p>

// compileAsyncを使用（テンプレートを再利用する場合）
const template = await slm.compileAsync(src, options);
const html2 = await template(model);

console.log(html2); // <p>Async Content</p>
```
`renderAsync`/`compileAsync`を使用した場合、テンプレート内で`async/await`が利用可能です。テンプレート内で非同期関数を使用しない場合は、同期的でより高速な`render`と`compile`メソッドが利用可能です。

#### model

`renderAsync`/`render`の引数として、テンプレート内で使用するデータを渡します。
データには直接その名前でアクセスできます。また、helpers関数をoptionの`helpersName`で指定したオブジェクトに登録すると、それらの関数にも直接その名前でアクセスできます。

modelの使用例: 

```javascript
const model = {
	page: {
		title: "hello"
	},
	helpers: {
		upper: (v) => v.toUpperCase()
	}
};
const html = await slm.renderAsync(src, model, options);
```
```slim
p = upper(page.title)
/ → <p>HELLO</p>
```

#### オプション

##### per-callオプション
`renderAsync`/`render`、`compileAsync`/`compile`使用時にオプションとして渡すことができます。

| オプション | デフォルト | 説明 |
| :--- | :--- | :--- |
| **`filename`** | - | テンプレートのファイル名。エラー報告やレイアウト機能の相対パスの解決に使われる。相対パスによるファイル指定を使う場合は必須 |
| **`basePath`** | - | レイアウト機能での絶対パス解決時のルートディレクトリ。絶対パスによるファイル指定を使う場合は必須 |
| **`useCache`** | `true` | `false`にするとコンパイル済みのキャッシュを無効にする |
| **`mergeAttrs`** | `{class:' '}`| class/id属性の結合方法を定義。渡した値はデフォルトとマージされず置換される。例`{class:' ',id:'-'}` |
| **`sortAttrs`** | `true` | タグ中の属性をアルファベット順にソートする。`false` の場合、記述順を維持する |
| **`format`** | `xhtml` | 出力形式。`html`に変更可能。`html`では空要素が`/`で閉じられない |
| **`autoDestructuring`** | `true` | データの分割代入を自動で行い、`this.`を省略して変数にアクセスできるようにする |
| **`destructuringExclude`** | `[]` | 自動分割代入から除外する識別子名の配列 |
| **`helpersName`** | `helpers` | model内のhelpers関数群の名前を登録する。デフォルトでは、自動分割代入と合わせて`this.helpers.myFilter`に`myFilter`でアクセス可能になる |
| **`contentName`** | `content` | model内のcontentプロパティの名前を登録する。デフォルトでは、slm-neoのレイアウト機能を使用しない場合に、`this.content`に`content()`でアクセス可能になる |
| **`require`** | - | テンプレート内でモジュールをロードするためのカスタム`require`関数。ESM/Deno環境で利用できます。 |

オプション使用例: 

```javascript
const options = {
	basePath: './views',
	filename: 'index.slm',
	useCache: process.env.NODE_ENV === 'production',
	format: 'html'
};

const html = await slm.renderAsync(src, model, options);
```

カスタム`require`の使用例:

```javascript
import { createRequire } from 'node:module';
const customRequire = createRequire(import.meta.url);

const html = await slm.renderAsync(src, model, { require: customRequire });

// .slm テンプレート内:
// - const os = require('node:os')
// p Platform: ${os.platform()}
```

##### コンストラクタオプション

コンストラクタでは上記のper-callオプションに加え下記のオプションが使用可能。

| オプション | デフォルト | 説明 |
| :--- | :--- | :--- |
| **`attrDelims`** | `{'(':')','[':']'}` | 属性のデリミタをカスタマイズ。コンストラクタ専用 |

コンストラクタオプション使用例: 

```javascript
import slm from 'slm-neo';
import VMNode from 'slm-neo/lib/vm_node.js';

const template = new slm.Template(VMNode, {
  mergeAttrs: { class: ' ', id: '-' },
});
const html = await template.renderAsync(src, model, options);
```

### ExpressJSとの連携

```javascript
import express from 'express';
import slm from 'slm-neo';

const app = express();

app.set('views', './views');
app.set('view engine', 'slm');
app.engine('slm', slm.__express);
```

コンストラクタレベルのオプションを指定して初期化する場合は、共有の
`slm.__express` ではなく独立したエンジンを生成します:

```javascript
app.engine('slm', slm.createExpressEngine({ format: 'html' }));
```

`createExpressEngine` の呼び出しごとに独立したエンジン (独自のコンパイル
キャッシュ付き) が返るため、複数のアプリ間で干渉しません。コンパイルに
影響するオプション (`format`、`mergeAttrs`、`helpersName` 等) は
`res.render` ごとに渡すこともできます。唯一の例外は `attrDelims` で、
コンストラクタ専用のままです。Express の予約キー (`settings`、`cache`、
`_locals`) がテンプレートのモデルデータに混入することはありません。
(`expressOpts` は `createExpressEngine` の非推奨の別名として残されています。)

## Ruby Slimとの違い

[Slim](http://slim-lang.com/)をすでにご存知の場合、slm-neoのHTML生成構文自体はほとんど同じですが、ロジックはJavaScriptベースで大きく異なります。主な違いは以下の通りです。

- **JavaScriptベースのロジック**: 制御フローや式にJavaScriptを使用します。
	- `- if items.length` (Rubyの`- if items.any?`に相当)
	- `- for item of items` (Rubyの`- for item in items`に相当)
- **ネイティブ Async/Await**: `async/await`をネイティブにサポート。
	- `p = await db.fetchData()`
	- `- if await checkPermission() ...`
- **ES6スタイルの補完**: `#{var}`ではなく`${var}`を使用します。
	- `${var}`: HTMLエスケープされた出力。
	- `${=var}`: エスケープなし（Raw）の出力。
- **パイプライン記法**: `${}`内で`|`を使って直感的にヘルパー関数を繋げられます。
	- `p Hello ${ name | upper }`
- **レイアウト機能**: `render 'name'`の代わりに`partial('name')`を、`yield`の代わりに`content()`を使用します。
- **HTML整形機能非搭載**: HTML整形機能は含まれていません。レンダリング速度とコアエンジンの「スリムさ」を重視しているためです。整形が必要な場合は[Prettier](https://prettier.io/)等の外部ツールを併用してください。

## 構文リファレンス

slm-neoは、インデントによる入れ子、タグのショートカット（`#`, `.`）、行インジケーター（`|`, `-`, `=`, `==`）など、[Slim](http://slim-lang.com/)のコア構文を継承しています。

### ロジックと式

すべてのロジックと式はJavaScriptで記述します。slm-neo独自の記法でより簡潔に記述できることもあります。

#### 自動分割代入

デフォルトでは、slm-neoはレンダリング関数の開始時に`this`のトップレベルプロパティを自動的に分割代入します。これにより、JS標準と違い、`this.`プレフィックスなしでプロパティにアクセスできます。

> **注意点**: 自動分割代入はレンダリング関数の開始時に`this`直下のプロパティを評価します。動的なゲッターやレンダリング途中で値が変わるプロパティについては、`this`の省略を使用せず明示的に`this.dynamicValue`のように記述するか、モデルの第二階層以下にネストして使用してください。

#### 制御フロー

ブロックはインデントで定義します。JavaScript構文がそのまま使えます。また、slm-neo独自の略記法として、`if`, `else if`, `for`, `while`, `switch`, `catch` の直後の`()`は省略可能です。

```slim
- if isAdmin
	p Welcome, Admin!
- else if user
	p Welcome, ${user.name}
- else
	p Please log in.

- for item of items
	li = item.name
```

#### 出力と補完

`=`・`==`：JavaScriptによる出力行

- `p = user.name`: エスケープされた出力
- `p == raw`: エスケープなしの出力

`${}`：テキスト中の補完出力

- `${title}`: エスケープされた補間出力
- `${=rawHtml}`: エスケープなしの補間出力

#### 属性値

- `a href=target.url`: シンプルなJS式
- `a(href=url)`: pugのように属性を括弧で囲むことも可能
- `div class=(active ? "on" : "off")`: スペースを含む式には括弧が必要
- `div class="${active ? 'on' : 'off'}"`: 補完出力を使用することも可能
- `input type="checkbox" checked=true`: 真偽値による論理（`true`/`false`/`null`/`undefined`をサポート）
- `a class=["btn", "btn-primary"]`: 配列は自動的にスペースで結合される

#### ヘルパーパイプライン記法

`${ 引数 | ヘルパー名 }`の形式でヘルパーのパイプライン記法をサポートしています。

**自動非同期サポート**: `renderAsync`使用時、パイプライン記法では非同期ヘルパー関数が自動的に処理されます。個々のステップに`await`を書く必要はありません。

```slim
p ${title | upper}
/ → <p>upper(title)</p>

p class="${ size, 'btn-' | prefix }"
/ → <p class="prefix(size, 'btn-')"></p>

${ message | upper | getPostTitle("x", "y") }
/ → await getPostTitle(upper(message), "x", "y")
/ `getPostTitle`が非同期関数でも`await`の記述なしでも正しく動作します。
```

### レイアウト

レイアウト機能により、サイト共通の構造とページ固有のコンテンツを分離できます。
- `- extend('layout')`: レイアウトファイルを指定します。
- `== content()`: レイアウトファイル内でメインテンプレートの内容を出力します。
- `- content('sidebar')`: 名前付きブロックを定義します。
- `== content('sidebar')`: 名前付きブロックを出力します。

layout.slm
```slim
doctype html
html
	body
		header: h1 My Site
		main
			/ メインコンテンツ
			== content()
		aside
			/ サイドバー（名前付きブロック）
			== content('sidebar')
```

index.slm
```slim
- extend('layout')
 
/ メインコンテンツの定義
h2 Welcome to the page!
p この内容はレイアウトのcontent()ブロックに挿入されます。

/ 名前付きブロック 'sidebar' の定義
- content('sidebar')
	nav
		ul
			li: a href="/" Home
			li: a href="/about" About
```

#### パーシャル

`partial()`を使って外部のサブテンプレートをレンダリングします。

##### 基本的な使い方

```slim
/ ./header.slmを現在のコンテキストでレンダリング
== partial('header')

/ ./item.slmをカスタムモデルを指定してレンダリング
== partial('item', {name: 'Apple', price: 100})
```

##### ブロック付きパーシャル

パーシャルにブロックを渡すことができ、渡された内容は`content()`で出力可能です。

```slim
== partial('container')
	p この内容はcontainer内にネストされます。
```

container.slm
```slim
.wrapper
	== content()
```

##### Mixins（再利用可能なブロック）

同一テンプレート内でブロックを再利用するために使用します。

```slim
/ Mixinの定義
= mixin('userCard', 'user')
	.card
		/ ミクシンの引数には `this.` をつけてアクセスします
		h3 = this.user.name
		p = this.user.email
		/ ミクシン内でもコンテキスト変数には `this` なしでアクセスできます
		/ slm.render(src, {systemStatus: 'OK'}, options) でのレンダリング時
		p System Status: ${systemStatus}

/ テンプレート内で複数回使用
= mixin('userCard', currentUser)
- for (let friend of friends)
	= mixin('userCard', friend)
```

> **注意点**: ミクシン引数（例: `this.user`）にアクセスする際は、常に `this.` プレフィックスが必要です。一方でミクシン外のコンテキスト変数（例: `systemStatus`）には `this` なしでそのままアクセスできます。

##### カスタムブロックヘルパー（Shortcodes）

インデントされたボディを持つ出力ブロックを使用すると、slm-neoは内部的に引数の最後にコールバック関数を追加します。
slm-neoはこのコールバック関数を同期・非同期にかかわらず解決する`yieldBlock`関数を提供しています。この関数を実行すると、インデントブロックのレンダリング結果（HTML文字列）が返されます。

```slim
= mySection(title)
	p ネストされたブロックの内容
```

ヘルパー関数の定義（外部ファイル）

```javascript
import slm from 'slm-neo';

export const mySection = function(title, cb) {
  // yieldBlock関数
  // 第1引数: コンテキスト (通常は this)
  // 第2引数: テンプレートから渡されたブロック (コールバック)
  // 第3引数: ブロックの結果を受け取って最終的な出力を返す関数
  return slm.yieldBlock(this, cb, (content) => {
    // content にはレンダリング済みのHTML文字列が入ります。
    // 同期・非同期の解決はyieldBlock内部で行われるため、ここでは文字列操作に集中できます。
    const html = `
      <section class="custom-section">
        <h2>${slm.escape(title)}</h2>
        <div class="content">${content}</div>
      </section>
    `;
    // HTMLとして出力するため slm.safe でラップします
    return slm.safe(html);
  });
};
```

##### テキストファイルの読み込み

`include()` を使って、外部ファイルをテンプレートとしてコンパイルせず生テキストのまま埋め込むことが可能です。`== include(...)` で生出力、`= include(...)` で HTMLエスケープあり出力になります。

JSON-LDのようなSEO用データの読み込みといった用途でも使えます

```slim
script type="application/ld+json"
	== include('ld.json')
```

#### 外部ファイル読み込み時の注意点

レイアウト機能の`partial()`や`include()`などで外部ファイルを読み込む際は以下にご注意ください。
- Node.jsとDenoで利用可能です (Denoでは`--allow-read`が必要)。ブラウザビルドでは利用できません
- 存在しない・読めないファイルを指定した場合は例外を投げます
- パスの解決：記述されたパスが相対パスの場合、オプションの`filename`を基準に解決されます。絶対パスの場合、オプションの`basePath`を基準に解決されます
- 拡張子の省略：記述されたファイル名に`.`がない場合`.slm`を追加した名前のファイルが読み込まれます

## ブラウザでの利用

slm-neoはブラウザ向けに2種類のビルドを`dist/`ディレクトリに提供しています。

### ソースからのビルド

DenoまたはNode.jsを使用して、ブラウザ用バンドルを自分でビルドできます。

Denoを使用する場合（推奨）
```bash
deno task build
```

Node.jsを使用する場合
```bash
npm install
node build.js
```

### `slm-browser.js`（フルバージョン）
**コンパイラ**と**ランタイム**の両方を含みます。ブラウザ上で直接Slm文字列をコンパイルする場合に使用します。

```html
<script src="dist/slm-browser.js"></script>
<script>
	const html = Slm.render('h1 Hello ${name}', {name: 'World'});
</script>
```

### `slm-vm-browser.js`（ランタイムのみ）
**ランタイム(VM)**のみを含みます。大幅に軽量・高速で、セキュリティも向上します（`eval`を使用しません）が、テンプレートをコンパイルすることはできません。プロダクション環境ではこちらが推奨されます。

#### テンプレートの事前コンパイル
サーバー側またはビルド時に`slm.template.src()`を使ってテンプレートをJavaScriptコードに変換しておきます。

```javascript
// ビルドスクリプト(Node.js/Deno)
const compiledSrc = slm.template.src('h1 Hello ${name}');
// この文字列をファイルに保存します（例: templates.js）
```

#### 事前コンパイル済みテンプレートのブラウザでの利用例

```html
<script src="dist/slm-vm-browser.js"></script>
<!-- templates.jsにwindow.myTemplate = [function(vm){...}]が定義されていると想定 -->
<script src="dist/templates.js"></script>
<script>
	const vm = new SlmVM();
	const templateFn = vm.runInContext(window.myTemplate);
	const html = templateFn({name: 'World'}, vm);
</script>
```

## ライセンス

slm-neoは[MITライセンス](http://www.opensource.org/licenses/MIT)の下で公開されています。

## 謝辞

このプロジェクトは、[slm-lang](https://github.com/slm-lang)チームによるオリジナルの[slm](https://github.com/slm-lang/slm)を現代化したフォークです。このエレガントなテンプレートエンジンの基礎を築いてくださった彼らの活動に深く感謝します。

### スペシャルサンクス

- **Yury Korolev** (https://github.com/yury), オリジナルの[slm](https://github.com/slm-lang/slm)作成者
- **AnjLab** (http://anjlab.com), 素晴らしいオリジナルの[slm-lang](https://github.com/slm-lang)チーム
- **ngsctt** (https://github.com/ngsctt), [slm-mod](https://github.com/ngsctt/slm-mod)の作成者。Slmエンジンの近代化に多くのインスピレーションをいただきました
- **Andrew Stone** (https://github.com/stonean), [Slim](https://github.com/slim-template/slim)作成者
- **Magnus Holm** (https://github.com/judofyr), [Temple](https://github.com/judofyr/temple)作成者
- **Daniel Mendler** (https://github.com/minad), 両プロジェクトのメンテナ
- **John Firebaugh** (https://github.com/jfirebaugh), [Skim](https://github.com/jfirebaugh/skim)作成者
