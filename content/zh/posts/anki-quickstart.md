---
title: 记词软件 Anki 入门
description: "用 Anki 背日语单词，从社区下载现成牌组，参考 anki-jlpt-decks 调整牌组设置。跟着例子走一遍看卡、回忆和评分的过程，再用插件和多端同步把学习记录带到手机上。"
date: 2025-08-14
categories: [tools]
tags: [anki, learning]
cover: https://images.unsplash.com/photo-1585832770485-e68a5dbfad52?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

最近在学习日语，需要背单词，一连看了好几个软件，发现要么收费，要么广告太多。当然这也可以理解，但是对用户来说用起来确实不太舒服。最后我还是找到了开源免费的替代品 Anki。Anki 是一款卡片式记词软件，本身完全开源免费，默认不包含任何词库，但可以通过社区导入牌组的方式添加生词本，然后每天按计划记忆。Anki 还支持通过注册账户进行多端同步，在不同设备上都能同步学习记录。看了一圈下来，Anki 确实是个不错的选择，下面我就来介绍一下如何上手使用 Anki。

![home page](https://p3-sign.toutiaoimg.com/tos-cn-i-axegupay5k/016e70117ecc44a283095bbbed61c3d6~tplv-tt-origin-web:gif.jpeg?_iz=58558&from=article.pc_detail&lk3s=953192f4&x-expires=1756229474&x-signature=%2BiojfEDJci1Cg%2B2BGgMg%2FYnuz4I%3D)

## 下载和安装

首先到 [Anki 官网](https://apps.ankiweb.net/)，点击右上方的下载按钮即可开始下载 Anki。Anki 同时支持 Windows、Linux 和 macOS 桌面平台，也支持 Android 和 iOS 移动端，跨平台支持非常全面。

![download](https://p3-sign.toutiaoimg.com/tos-cn-i-6w9my0ksvp/4b7c43b84dec49a6a1bc52db12a15288~tplv-tt-origin-web:gif.jpeg?_iz=58558&from=article.pc_detail&lk3s=953192f4&x-expires=1756229474&x-signature=pzCa8ZUZXyjBvDrIOQyzn3XJGF8%3D)

## 开始使用

### 下载牌组

首次打开软件，你会发现里面是空的，这很正常，因为 Anki 是开源软件，默认不带任何生词本。要开始背词，第一件事就是去下载牌组——牌组就是 Anki 里的生词本。Anki 有一个庞大的社区，你可以不费吹灰之力地找到大量现成牌组。

通过官网[分享的牌组](https://ankiweb.net/shared/decks)就可以查找牌组了，你可以按语言或用途筛选，如果找不到，也可以直接搜索。

我这里只下载了几个牌组，下载太多也记不过来，建议只挑自己真正需要的。

- [4000 Essential English Words (all books)](https://ankiweb.net/shared/info/1104981491)，这个牌组的评分挺高，英英释义，包含了近 4000 个单词，附带读音和图片说明，是很好的学习材料
- [【简体・繁體中文】【egg rolls】JLPT N1 ～ N5 单词＋补充（含语音、例句）v2](https://ankiweb.net/shared/info/832276382)，这个牌组包含了 14000 多条笔记，涵盖 N1-N5 的大量单词并附带语音和例句，因为体积太大，作者建议直接去 GitHub 下载，足见其良心程度
- [Japanese course based on Tae Kim's grammar guide & anime](https://ankiweb.net/shared/info/911122782)，这个牌组包含了 2000 多条例句和语音，涵盖大量语法知识点，特点是所有例句全部来自日本动画，喜欢通过动漫学日语的可以看看

这里只列举我下载的几个，Anki 上还有大量牌组就不多做介绍了，有兴趣的可以自行查看。下载完成之后，点击 Anki 菜单栏的「文件 -> 导入」，选择刚刚下载的 `.apkg` 格式牌组，就可以导入到 Anki 中了。一些牌组有自己的说明，导入之前建议仔细查看，并按照说明进行设置。

![deck](https://p3-sign.toutiaoimg.com/tos-cn-i-6w9my0ksvp/4b91f042a7994b0e89b91198cfc8ca38~tplv-tt-origin-web:gif.jpeg?_iz=58558&from=article.pc_detail&lk3s=953192f4&x-expires=1756229474&x-signature=PoGwOf0UQzPKjwWRkjxvgSM9geY%3D)

### 牌组设置

各个牌组的推荐设置都不尽相同，这里以我正在学习的 [anki-jlpt-decks](https://github.com/5mdld/anki-jlpt-decks) 为例，它为 Anki 的牌组设置做了说明，即便你不使用这个牌组，也可以参考配图看看各项设置是怎样调整的。

![图片说明](https://camo.githubusercontent.com/ff942e2483836eedd7cd3598a7d0b56feb7dc6f5e10c74c35031f7dfa95e7086/68747470733a2f2f7075622d39306230623261666132363434376238623832346333643035643865323734662e72322e6465762f755069632f323032353033313448706f5478792e706e67)

### 开始记词

一切准备就绪之后，就可以开始记词了。点开之前导入的牌组，点击要学习的章节就可以开始学习。软件会逐个显示单词，我们可以先回忆单词的意思，然后点击「显示答案」查看释义，再根据掌握程度选择相应评分。对于不会或比较困难的单词，Anki 会反复安排复习；对于你认为容易的单词，Anki 就会拉长间隔后再提醒复习。经过长期坚持，词汇量就会逐渐提升。背单词是一个长期过程，切勿三天打鱼两天晒网，坚持下来才能看到效果。

如果你使用电脑版 Anki，还可以用快捷键省去频繁点鼠标的时间。在电脑版上，显示答案是空格键，选择四个评分选项分别是数字键 `1`–`4`；如果牌组包含音频，还可以按 `R` 键重播音频辅助记忆。

![memory](https://p3-sign.toutiaoimg.com/tos-cn-i-6w9my0ksvp/6bc259985d744ddba28228052be1e24e~tplv-tt-origin-web:gif.jpeg?_iz=58558&from=article.pc_detail&lk3s=953192f4&x-expires=1756229474&x-signature=FiFqanm8IqhmMKZ9lpJC7kz6%2Fi4%3D)

## 高级设置

### 插件

Anki 也有自己的插件系统，可以补充软件原生没有的功能。点击官网右上角的 [Add-ons](https://ankiweb.net/shared/addons) 即可打开插件列表，点进插件详情页就能看到详细说明和一串数字形式的插件 ID。在 Anki 中，点击菜单栏「工具 -> 插件」，打开插件对话框，点击右侧的「获取插件」按钮，粘贴插件 ID 即可安装。插件安装完成后需要重启软件才能生效。

目前我觉得 Anki 的原生功能已经挺完整，没什么必须安装的插件，所以我只装了一个 [Review Heatmap](https://ankiweb.net/shared/info/1771074083)。它模仿 GitHub 的提交视图，为 Anki 添加了学习热力图，可以直观展示每天的背词记录。这个插件的 ID 是 `1771074083`，按上面的步骤安装并重启软件就能看到热力图了。

![热力图](https://raw.githubusercontent.com/glutanimate/review-heatmap/main/screenshots/review-heatmap-1.png)

### 多端同步

首先点击官网右上角的 [AnkiWeb](https://ankiweb.net) 注册一个账户。注册完成后打开软件，点击菜单栏「工具 -> 设置」，找到「同步」，输入刚刚注册的账户。这样就开启了 Anki 的多端同步功能，以后在其他设备的 Anki 客户端登录同一个账户，就可以自动同步牌组和学习记录了。需要注意的是，AnkiWeb 可能会清理长期不活跃账户的云端数据，如果你打算较长时间暂停使用，建议手动导出备份一份牌组和学习记录。

以上就是关于 Anki 的入门介绍，我觉得这款软件还是蛮好用的。大家平时都在用什么背词工具，欢迎在评论区交流。
