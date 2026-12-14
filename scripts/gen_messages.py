# -*- coding: utf-8 -*-
"""Generate zh/en/ja message catalogs. Key = Chinese source text.
Format per line: 中文|English|日本語
"""
import json, os

RAW = r"""
总览|Overview|概要
仪表盘|Dashboard|ダッシュボード
数据概览|Data overview|データ概要
纤检对照台|Fiber inspection console|繊維検査コンソール
AI 问答|AI Q&A|AI質問応答
AI 对话|AI chat|AIチャット
商品管理|Products|商品管理
用户管理|Users|ユーザー管理
用户与权限|Users & permissions|ユーザーと権限
任务看板|Kanban|カンバン
消息|Messages|メッセージ
组件示例|Component examples|コンポーネント例
表单|Forms|フォーム
基础表单|Basic form|基本フォーム
分步表单|Multi-step form|ステップフォーム
抽屉与弹窗|Sheet & dialog|ドロワーとダイアログ
抽屉与弹窗表单|Sheet & dialog form|ドロワーとダイアログフォーム
高级表单模式|Advanced form patterns|高度なフォームパターン
数据请求示例|Data fetching demo|データ取得例
图标|Icons|アイコン
账户|Account|アカウント
通知中心|Notifications|通知センター
登录|Sign in|ログイン
开发者选项|Developer options|開発者オプション
系统|System|システム
概览|Overview|概要
商品详情|Product details|商品詳細
设置|Settings|設定
关于|About|について
通用|General|一般
导航|Navigation|ナビゲーション
搜索|Search|検索
搜索…|Search…|検索…
搜索页面、功能或操作…|Search pages, features or actions…|ページ・機能・操作を検索…
搜索列…|Search columns…|列を検索…
搜索会话|Search conversations|会話を検索
取消|Cancel|キャンセル
确定|Confirm|確定
确定要执行吗？|Are you sure?|実行してもよろしいですか？
此操作不可撤销。|This action cannot be undone.|この操作は取り消せません。
继续|Continue|続行
保存|Save|保存
保存修改|Save changes|変更を保存
保存中…|Saving…|保存中…
删除|Delete|削除
编辑|Edit|編集
新增商品|Add product|商品を追加
新增用户|Add user|ユーザーを追加
创建用户|Create user|ユーザーを作成
创建商品|Create product|商品を作成
编辑商品|Edit product|商品を編集
提交意见|Submit feedback|フィードバックを送信
提交表单|Submit form|フォームを送信
重置|Reset|リセット
清除|Clear|クリア
关闭|Close|閉じる
更多|More|もっと見る
重试|Retry|再試行
是|Yes|はい
否|No|いいえ
添加|Add|追加
查看说明|View details|説明を見る
了解更多|Learn more|詳しく見る
返回上一页|Go back|前のページへ戻る
回到首页|Back to home|ホームに戻る
退出登录|Sign out|ログアウト
打开菜单|Open menu|メニューを開く
切换侧边栏|Toggle sidebar|サイドバーを切り替え
跳到主要内容|Skip to main content|メインコンテンツへスキップ
登录中…|Signing in…|ログイン中…
以游客身份进入|Continue as guest|ゲストとして続ける
正在进入…|Entering…|入場中…
游客登录失败，请稍后重试|Guest sign-in failed, please try again|ゲストログインに失敗しました。後でもう一度お試しください
登录失败，请重试|Sign-in failed, please retry|ログインに失敗しました。再試行してください
无法连接服务器，请稍后重试|Cannot connect to the server, please try again|サーバーに接続できません。後でもう一度お試しください
用户名或密码错误|Invalid username or password|ユーザー名またはパスワードが正しくありません
请先登录|Please sign in first|まずログインしてください
请先配置密钥|Please configure the API key first|まずAPIキーを設定してください
请先选择模型|Please select a model first|まずモデルを選択してください
请重新登录|Please sign in again|再ログインしてください
未登录|Not signed in|未ログイン
登录后按你的权限使用系统|Sign in to use the system with your permissions|権限に応じてシステムをご利用いただけます
用户名|Username|ユーザー名
密码|Password|パスワード
请输入用户名|Enter your username|ユーザー名を入力
请输入密码|Enter your password|パスワードを入力
请输入用户名和密码|Enter your username and password|ユーザー名とパスワードを入力
主题|Theme|テーマ
选择主题|Select theme|テーマを選択
选择语言|Select language|言語を選択
切换主题|Switch theme|テーマを切り替え
切换深色模式|Toggle dark mode|ダークモードを切り替え
切换深色/浅色模式|Toggle dark/light mode|ダーク/ライトモードを切り替え
使用浅色主题|Use light theme|ライトテーマを使用
使用深色主题|Use dark theme|ダークテーマを使用
暗色模式|Dark mode|ダークモード
当前皮肤不支持暗色模式|Current skin does not support dark mode|現在のスキンはダークモードに対応していません
皮肤风格|Skin style|スキンスタイル
选择皮肤|Select skin|スキンを選択
界面外观|Appearance|外観
界面外观与 AI 问答|Appearance & AI Q&A|外観とAI質問応答
设置分区|Settings section|設定セクション
关于本软件|About this software|このソフトウェアについて
版本信息|Version info|バージョン情報
数据说明|Data notes|データについて
基沃托斯|Shittim|シティム
陶土|Clay|クレイ
靛紫|Indigo|インディゴ
翠绿|Emerald|エメラルド
黑白|Monochrome|モノクロ
灰阶|Grayscale|グレースケール
笔记本|Notebook|ノートブック
浅绿|Light green|ライトグリーン
禅意|Zen|ゼン
星野|Astro vista|アストロビスタ
青碧|Teal|ティール
语言|Language|言語
语言 / Language|Language|言語 / Language
简体中文|Simplified Chinese|簡体字中国語
English|English|英語
日语|Japanese|日本語
按面料成分查询检测方法、标准号与检测路线，依据可追溯。|Look up testing methods, standard numbers and routes by fabric composition, with traceable sources.|生地成分で試験方法・規格番号・試験ルートを検索し、根拠を追跡できます。
纤维成分与检测标准查询助手|Fiber composition & testing standard assistant|繊維成分と検査基準の検索アシスタント
纤检对照台 - 纤维成分与检测标准查询助手|Fiber Console - Fiber Composition & Testing Standard Assistant|繊維検査コンソール - 繊維成分と検査基準の検索アシスタント
按面料成分查检测方法、标准号与检测路线，每条依据都可追溯。|Look up testing methods, standard numbers and routes by fabric composition — every source is traceable.|生地成分で試験方法・規格番号・試験ルートを検索、すべての根拠を追跡できます。
用一句话描述面料，得到步骤化检测建议与依据。|Describe the fabric in one sentence to get step-by-step testing advice and sources.|生地を一言で説明すると、段階的な試験提案と根拠が得られます。
纤维成分与检测标准查询助手的后台界面|Admin interface for the fiber composition & testing standard assistant|繊維成分と検査基準の検索アシスタントの管理画面
收录的是研发演练数据，不是真实检测标准，仅用于课程演示与产品验证，请勿作为检测依据。|This is rehearsal data for R&D, not real testing standards. For course demo and product validation only — do not use as a basis for testing.|これは開発用のリハーサルデータで、実際の検査基準ではありません。講義デモと製品検証のみに使用し、検査根拠として使用しないでください。
练习用示例数据，请勿当作真实数据|Sample data for practice, not real data|練習用のサンプルデータです。実際のデータではありません
姓名|Name|氏名
邮箱|Email|メール
手机号|Phone|電話番号
价格|Price|価格
分类|Category|分類
状态|Status|状態
角色|Role|役割
操作|Actions|操作
启用|Enabled|有効
停用|Disabled|無効
在线|Online|オンライン
离线|Offline|オフライン
普通用户|Regular user|一般ユーザー
管理员|Administrator|管理者
超级管理员|Super admin|スーパー管理者
请选择分类|Select a category|カテゴリを選択
请选择角色|Select a role|役割を選択
请选择状态|Select a status|状態を選択
请选择国家/地区|Select country/region|国/地域を選択
请选择省份/地区|Select province/region|州/地域を選択
请选择|Select|選択してください
请选择有效的角色|Select a valid role|有効な役割を選択してください
商品名称|Product name|商品名
商品描述|Product description|商品説明
请输入商品名称|Enter product name|商品名を入力
请输入商品描述|Enter product description|商品説明を入力
请填写价格|Enter a price|価格を入力
商品名称至少 2 个字符|Product name must be at least 2 characters|商品名は2文字以上で入力してください
商品描述至少 10 个字符|Product description must be at least 10 characters|商品説明は10文字以上で入力してください
价格必须大于 0|Price must be greater than 0|価格は0より大きくしてください
商品创建成功！|Product created successfully!|商品を作成しました！
显示名|Display name|表示名
请先配置密钥|Please configure the API key first|まずAPIキーを設定してください
模型服务商|Model provider|モデルプロバイダー
模型名称|Model name|モデル名
已填默认值，可改成该服务商的其他模型|Default value filled in; you can use another model from this provider|デフォルト値が入力されています。このプロバイダーの他のモデルに変更できます
只存在当前标签页的 sessionStorage，关闭标签页即失效。|Stored only in this tab's sessionStorage; cleared when the tab is closed.|このタブのsessionStorageにのみ保存され、タブを閉じると無効になります。
平台|Platform|プラットフォーム
项目|Project|プロジェクト
还没有项目，新建一个就会出现在这里。|No projects yet — create one and it will appear here.|プロジェクトはまだありません。作成するとここに表示されます。
查看项目|View project|プロジェクトを見る
分享项目|Share project|プロジェクトを共有
删除项目|Delete project|プロジェクトを削除
升级专业版|Upgrade to Pro|プロ版にアップグレード
账单|Billing|請求
升序|Ascending|昇順
降序|Descending|降順
隐藏|Hide|非表示
清除筛选|Clear filter|フィルターをクリア
跳到上一页|Go to previous page|前のページへ
跳到下一页|Go to next page|次のページへ
跳到第一页|Go to first page|最初のページへ
跳到最后一页|Go to last page|最後のページへ
每页行数|Rows per page|1ページあたりの行数
从|From|〜から
重置筛选条件|Reset filters|フィルターをリセット
选择要显示的列|Choose columns to display|表示する列を選択
显示列|Show columns|列を表示
列设置|Column settings|列の設定
没有可显示的列|No columns to display|表示できる列がありません
暂无数据|No data|データがありません
没有匹配项|No matches|一致する項目がありません
没有找到匹配项|No matches found|一致する項目が見つかりません
邮箱格式不正确|Invalid email format|メールアドレスの形式が正しくありません
密码至少 8 个字符|Password must be at least 8 characters|パスワードは8文字以上で入力してください
密码至少 6 位|Password must be at least 6 characters|パスワードは6文字以上で入力してください
至少 8 个字符|At least 8 characters|8文字以上
手机号至少 10 位|Phone number must be at least 10 digits|電話番号は10桁以上で入力してください
姓名至少 2 个字符|Name must be at least 2 characters|氏名は2文字以上で入力してください
请填写年龄|Enter your age|年齢を入力
年龄需满 18 岁|You must be at least 18|18歳以上である必要があります
网址格式不正确|Invalid URL format|URLの形式が正しくありません
简介至少 10 个字符|Bio must be at least 10 characters|自己紹介は10文字以上で入力してください
请选择技术框架|Select a framework|フレームワークを選択
请至少选择一项兴趣|Select at least one interest|興味を1つ以上選択してください
请选择性别|Select gender|性別を選択
请输入 6 位验证码|Enter the 6-digit code|6桁のコードを入力
请至少添加一个标签|Add at least one tag|タグを1つ以上追加してください
请先同意服务条款|Please agree to the terms of service|利用規約に同意してください
该邮箱已被注册|This email is already registered|このメールアドレスは既に登録されています
年龄|Age|年齢
个人网站|Website|ウェブサイト
个人简介|Bio|自己紹介
简单介绍一下自己…|Tell us a little about yourself…| yourselfを簡単に紹介してください…
技术框架|Framework|フレームワーク
支持搜索的下拉框|Searchable select|検索可能なセレクト
搜索框架…|Search frameworks…|フレームワークを検索…
兴趣|Interests|興味
可多选|Multiple selection|複数選択可
性别|Gender|性別
订阅邮件通知|Subscribe to email notifications|メール通知を購読
接收新功能与产品更新|Receive new features and product updates|新機能と製品の更新を受け取る
文本格式|Text formatting|テキスト形式
可多选的切换组|Multi-select toggle group|複数選択トグルグループ
加粗|Bold|太字
斜体|Italic|斜体
下划线|Underline|下線
我已阅读并同意服务条款|I have read and agree to the terms of service|利用規約を読み、同意しました
总体评分|Overall rating|総合評価
出生日期|Date of birth|生年月日
事件时间|Event time|イベント時刻
日期范围|Date range|日付範囲
验证码|Verification code|確認コード
6 位数字验证码|6-digit verification code|6桁の確認コード
喜欢的颜色|Favorite color|好きな色
系统取色器，支持十六进制色值|System color picker, supports hex values|システムカラーピッカー、16進数に対応
标签|Tags|タグ
按回车或点“添加”创建标签|Press Enter or click Add to create a tag|Enterキーまたは「追加」でタグを作成
头像|Avatar|アバター
拖拽或点击上传（不超过 5MB）|Drag or click to upload (max 5MB)|ドラッグまたはクリックでアップロード（最大5MB）
表单控件总览|Form controls overview|フォームコントロール一覧
覆盖常见表单控件 —— 基于 TanStack Form + shadcn/ui|Common form controls — built with TanStack Form + shadcn/ui|一般的なフォームコントロール — TanStack Form + shadcn/uiベース
文本输入|Text inputs|テキスト入力
下拉选择与组合框|Selects & comboboxes|セレクトとコンボボックス
复选框与单选框|Checkboxes & radios|チェックボックスとラジオ
开关与切换|Switches & toggles|スイッチとトグル
滑块|Sliders|スライダー
日期与时间|Date & time|日付と時刻
特殊输入|Special inputs|特殊入力
文件上传|File uploads|ファイルアップロード
表单数据预览|Form data preview|フォームデータのプレビュー
输入后按回车…|Type then press Enter…|入力してEnterを押してください…
移除|Remove|削除
上传文件|Upload file|ファイルをアップロード
把文件放到这里|Drop files here|ここにファイルをドロップ
把文件拖到这里，或点击选择文件|Drag files here, or click to select|ここにドラッグ、またはクリックしてファイルを選択
多个|Multiple|複数
一次只能上传 1 个文件|Only one file can be uploaded at a time|一度にアップロードできるのは1ファイルのみです
使用说明|User guide|使い方
快速开始|Quick start|クイックスタート
了解如何开始使用本应用。|Learn how to get started with this app.|このアプリの使い方を確認できます。
安装指南|Installation guide|インストールガイド
暂无内容|No content|コンテンツがありません
页面加载中|Loading page|ページを読み込み中
你没有访问此页面的权限。|You don't have permission to access this page.|このページにアクセスする権限がありません。
你没有访问此页面的权限。|You don't have permission to access this page.|このページにアクセスする権限がありません。
此页面未对你的角色开放|This page is not open to your role|このページはあなたの役割では利用できません
需要超级管理员权限|Super admin permission required|スーパー管理者権限が必要です
没有访问权限|No access permission|アクセス権限がありません
只有超级管理员可以管理用户|Only super admins can manage users|スーパー管理者のみユーザーを管理できます
只有超级管理员可以添加用户、设置权限。|Only super admins can add users and set permissions.|スーパー管理者のみユーザーの追加と権限設定ができます。
添加用户、设置角色与每个角色能看到的页面。变更后，对应用户下一次请求即刻生效。|Add users, set roles and the pages each role can see. Changes take effect on the affected user's next request.|ユーザーを追加し、役割と各役割が見られるページを設定します。変更は対象ユーザーの次のリクエストから即時反映されます。
内置游客账号不能修改|The built-in guest account cannot be modified|組み込みゲストアカウントは変更できません
系统必须保留至少一个超级管理员|The system must keep at least one super admin|システムには少なくとも1人のスーパー管理者が必要です
用户不存在|User not found|ユーザーが見つかりません
发生了意外错误，请重试。|An unexpected error occurred, please retry.|予期しないエラーが発生しました。再試行してください。
页面走丢了|Page lost|ページが見つかりません
抱歉，你要找的页面不存在，或者已经被移动了。|Sorry, the page you're looking for doesn't exist or has been moved.|お探しのページは存在しないか、移動された可能性があります。
欢迎回来|Welcome back|おかえりなさい
查看本期纤维检测数据概览。|View this period's fiber testing overview.|今期の繊維検査データ概要を表示します。
统计数据加载失败：|Failed to load statistics:|統計データを読み込めませんでした:
面积图数据加载失败：|Failed to load area chart data:|面グラフデータを読み込めませんでした:
饼图数据加载失败：|Failed to load pie chart data:|円グラフデータを読み込めませんでした:
出错了|Something went wrong|エラーが発生しました
加载中…|Loading…|読み込み中…
正在重试…|Retrying…|再試行中…
正在重试|Retrying|再試行中
没连上，再试一次|Connection lost, try again|接続できません。もう一度お試しください
字段联动、异步校验、动态增删行、嵌套对象、跨字段校验与表单级错误提示。|Field linking, async validation, dynamic rows, nested objects, cross-field validation and form-level errors.|フィールド連動、非同期検証、動的行、ネストオブジェクト、クロスフィールド検証とフォームレベルのエラー表示。
覆盖各种字段类型的完整表单示例。|A complete form example covering all field types.|あらゆるフィールドタイプを網羅した完全なフォーム例。
多步骤向导式表单示例。|A multi-step wizard form example.|複数ステップのウィザードフォーム例。
把表单放进抽屉和弹窗，提交按钮放在面板外面。|Put forms in a sheet or dialog, with the submit button outside the panel.|フォームをドロワーやダイアログに入れ、送信ボタンをパネル外に配置します。
维护商品台账（React Query + nuqs 表格示例）。|Manage the product ledger (React Query + nuqs table demo).|商品台帳を管理（React Query + nuqs テーブルの例）。
服务端预取 + 客户端水合 + Suspense 查询的完整示例。|A complete example of server prefetch + client hydration + Suspense queries.|サーバープリフェッチ + クライアントハイドレーション + Suspenseクエリの完全な例。
维护用户列表（React Query + nuqs 表格示例）。|Manage the user list (React Query + nuqs table demo).|ユーザー一覧を管理（React Query + nuqs テーブルの例）。
开发者选项已解锁|Developer options unlocked|開発者オプションが有効になりました
当前安装版本|Current installed version|現在のインストールバージョン
后退|Back|戻る
前进|Forward|進む
分享|Share|共有
复制|Copy|コピー
详情|Details|詳細
全选|Select all|すべて選択
清空|Empty|空にする
确定删除|Confirm delete|削除を確定
无法删除|Cannot delete|削除できません
删除成功|Deleted successfully|削除しました
更新成功|Updated successfully|更新しました
创建成功|Created successfully|作成しました
全部标为已读|Mark all as read|すべて既読にする
暂无通知|No notifications|通知はありません
请求格式不正确|Invalid request format|リクエスト形式が正しくありません
待邀请|Pending invitation|招待待ち
请输入价格|Enter a price|価格を入力
现行|Current|現行
料子|Fabric|生地
环节|Step|段階
方法|Method|方法
编号|Number|番号
选择日期范围|Select date range|日付範囲を選択
选择日期|Select date|日付を選択
国家/地区|Country/region|国/地域
其他|Other|その他
给你的体验打个分（0-10）|Rate your experience (0-10)|体験を評価してください（0-10）
切换界面的深浅配色|Switch the interface between light and dark|画面の明暗を切り替え
调整界面外观与 AI 问答|Adjust appearance and AI Q&A|外観とAI質問応答を調整
切换信息栏|Toggle info panel|情報パネルを切り替え
用户已创建|User created|ユーザーを作成しました
用户已更新|User updated|ユーザーを更新しました
用户已删除|User deleted|ユーザーを削除しました
填写下面的信息以创建商品。|Fill in the information below to create a product.|以下の情報を入力して商品を作成してください。
那定性呢|What about qualitative?|定性については？
那定量呢|What about quantitative?|定量については？
标识合规吗|Is the label compliant?|表示は合规ですか？
未收录|Not listed|未収録
年份|Year|年
试剂|Reagent|試薬
不适用|Not applicable|該当なし
备注|Remarks|備考
出处|Source|出典
没读到问题|No question received|質問を読み取れませんでした
问题不能为空|Question cannot be empty|質問は空にできません
模型没有按约定格式回答，请换个模型重试|The model did not reply in the expected format. Try another model.|モデルが指定形式で回答しませんでした。別のモデルでお試しください。
表单提交成功！|Form submitted successfully!|フォームを送信しました！
移除文件|Remove file|ファイルを削除
表单提交成功|Form submitted|フォームを送信しました
基础功能|Basic features|基本機能
设置分类|Set category|カテゴリを設定
选择纤检对照台的界面皮肤|Choose the skin for the Fiber Console|繊維検査コンソールのスキンを選択
选择界面皮肤与深浅配色|Choose a skin and light/dark palette|スキンと明暗配色を選択
上一张|Previous|前へ
下一张|Next|次へ
命令面板|Command palette|コマンドパレット
输入命令或搜索…|Type a command or search…|コマンドや検索語を入力…
请选择…|Please select…|選択してください…
文档|Documentation|ドキュメント
表格|Table|テーブル
关闭信息面板|Close info panel|情報パネルを閉じる
信息栏|Info panel|情報パネル
滚动到底部|Scroll to bottom|一番下へスクロール
滚动到顶部|Scroll to top|一番上へスクロール
刚刚|Just now|たった今
标为已读|Mark as read|既読にする
分页|Pagination|ページネーション
上一页|Previous page|前のページ
下一页|Next page|次のページ
更多页|More pages|さらにページ
侧边栏|Sidebar|サイドバー
加载中|Loading|読み込み中
关闭提示|Dismiss|閉じる
商品管理说明|Product management guide|商品管理ガイド
新增商品文档|Add product documentation|商品追加ドキュメント
编辑商品说明|Edit product guide|商品編集ガイド
删除商品|Delete product|商品を削除
删除规则|Deletion rules|削除ルール
表格能力|Table features|テーブル機能
表格功能说明|Table feature guide|テーブル機能ガイド
排序与筛选指南|Sorting & filtering guide|並べ替えとフィルターガイド
字段说明|Field descriptions|フィールドの説明
字段规范|Field specification|フィールド仕様
用户创建成功|User created|ユーザーを作成しました
用户更新成功|User updated|ユーザーを更新しました
用户删除成功|User deleted|ユーザーを削除しました
就绪|Ready|準備完了
已提交|Submitted|送信済み
输出中|Streaming|出力中
出错|Error|エラー
调用失败|Call failed|呼び出し失敗
已调用|Called|呼び出し済み
正在输出|Streaming|出力中
演示结束|Demo finished|デモ終了
发布助手|Publish assistant|アシスタントを公開
预设脚本演示 · 通过 useChat 流式输出|Scripted demo · streamed via useChat|スクリプトデモ · useChatでストリーミング
点击下方按钮，把这段对话流式播放出来。|Click the button below to play this conversation as a stream.|下のボタンでこの会話をストリーミング再生できます。
正在思考…|Thinking…|考えています…
重新开始|Restart|再開
发送下一条|Send next|次を送信
与|with|との
的对话|conversation|会話
发起语音通话|Start voice call|音声通話を開始
发起视频通话|Start video call|ビデオ通話を開始
打开会话菜单|Open conversation menu|会話メニューを開く
会话列表|Conversations|会話一覧
没有匹配的会话|No matching conversations|一致する会話がありません
还没有消息|No messages yet|まだメッセージがありません
选择会话|Select a conversation|会話を選択
回复框|Reply box|返信ボックス
发消息（Enter 发送，Shift+Enter 换行）|Send message (Enter to send, Shift+Enter for new line)|メッセージ送信（Enterで送信、Shift+Enterで改行）
发消息|Send message|メッセージを送信
添加附件|Add attachment|添付ファイルを追加
选择文件|Select file|ファイルを選択
发送消息|Send message|メッセージを送信
输入消息|Type a message|メッセージを入力
创建时间|Created at|作成日時
最后登录|Last login|最終ログイン
该操作不可撤销，用户的登录状态会立刻失效。|This action cannot be undone; the user's session will be invalidated immediately.|この操作は取り消せません。ユーザーのログイン状態は即座に無効になります。
角色与权限|Roles & permissions|役割と権限
用户列表|User list|ユーザー一覧
共三种角色，能力逐级递减。权限在服务端校验，前端只负责隐藏不可用的入口。|There are three roles with decreasing privileges. Permissions are checked server-side; the UI only hides unavailable entries.|役割は3段階で権限が递减します。権限はサーバー側で検証され、UIは利用できない項目を隠すだけです。
页面权限已保存，用户下次请求即刻生效|Page permissions saved; effective on the user's next request|ページ権限を保存しました。ユーザーの次のリクエストから有効です
角色可见页面|Pages visible to role|役割が表示できるページ
勾选后该角色可以在侧边栏进入对应页面；未勾选的页面直接访问会被拦下。|When checked, the role can open the page from the sidebar; unchecked pages are blocked on direct access.|チェックするとその役割はサイドバーからページを開けます。未チェックのページは直接アクセスがブロックされます。
页面|Page|ページ
不修改请留空|Leave blank to keep unchanged|変更しない場合は空欄にしてください
至少 6 位|At least 6 characters|6文字以上
内置超级管理员的角色不可修改，但可以修改密码。|The built-in super admin role cannot be changed, but its password can.|組み込みスーパー管理者の役割は変更できませんが、パスワードは変更できます。
""".strip().splitlines()

# 追加词条：scripts/ui_extra.txt（同样 中文|English|日本語 格式）
_extra = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui_extra.txt')
if os.path.exists(_extra):
    with open(_extra, encoding='utf-8') as f:
        RAW = RAW + [ln.rstrip('\n') for ln in f if ln.strip()]

def parse():
    zh, en, ja = {}, {}, {}
    for line in RAW:
        if not line.strip():
            continue
        parts = [p.strip() for p in line.split('|')]
        if len(parts) == 3:
            k, e, j = parts
            zh[k] = k
        elif len(parts) == 4:
            k, zh_text, e, j = parts
            zh[k] = zh_text
        else:
            raise SystemExit(f'bad line: {line}')
        en[k] = e
        ja[k] = j
    return zh, en, ja

if __name__ == '__main__':
    zh, en, ja = parse()
    out = os.path.join(os.path.dirname(__file__), '..', 'src', 'i18n', 'messages')
    os.makedirs(out, exist_ok=True)
    for name, data in [('zh', zh), ('en', en), ('ja', ja)]:
        with open(os.path.join(out, f'{name}.json'), 'w', encoding='utf-8', newline='\n') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print(f'zh={len(zh)} en={len(en)} ja={len(ja)}')
