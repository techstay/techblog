---
title: 火狐浏览器使用教程
description: "在 Firefox 里打开垂直标签页，让书签和搜索结果默认在新标签页打开。文中还介绍了如何找到浏览器配置目录、复制 Firefox-WinUI 主题文件并调整界面外观。"
date: 2025-11-19
categories: [tools]
tags: [firefox, browser]
cover: https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

之前我用过不少浏览器，不过兜兜转转最后还是回到了火狐的怀抱。选用火狐的原因很简单，就是「在新标签页打开收藏夹」、「在新标签页显示搜索结果」这几个功能。没想到这么实用的选项，不管是 Chrome 还是 Edge 竟然都没原生提供，可选的基本上只有火狐了。这篇文章就记录一下我日常配置火狐浏览器的一些经验。

## 功能定制

### 开启垂直标签页

首先在火狐浏览器的工具栏空白处右键，打开「定制工具栏」功能，你可以按自己的习惯大幅度调整火狐的界面布局。

我还建议在标签页栏上右键，选择「开启垂直标签页」。现在主流显示器的横向宽度都很充裕，但不少网页并没有针对宽屏做专门优化，左右留白很多。与其浪费这些横向空间，不如开启垂直标签页，顺便还能在纵向多腾出一点浏览高度。另外，如果你习惯同时开大量标签页，垂直排列也更方便快速定位想找的页面。

### 新标签页打开收藏网页和搜索结果

这项功能我认为非常实用，不用每次想开新网页时先手动新建空白标签页，再点书签或输入搜索词。可惜主流浏览器大多没做原生开关，只有火狐和少数 Chrome 衍生版支持。

开启方法很简单，打开火狐浏览器的 `about:config` 页面，搜索以下三项并全部设为 `true` 即可：

- `browser.search.openintab`
- `browser.tabs.loadBookmarksInTabs`
- `browser.urlbar.openintab`

## 浏览器美化

### Firefox-WinUI 主题

火狐浏览器的默认外观比较普通，不过我们可以通过扩展和用户主题自定义界面。这里我使用的是 [Firefox-WinUI](https://github.com/Lockframe/Firefox-WinUI)，它可以让火狐的外观与 Windows 11 紧密融合，并支持亚克力半透明效果，观感相当不错。

### 复制配置文件

首先在火狐浏览器中打开 `about:support` 页面，找到 `Profile Folder`（中文界面为「配置文件夹」），点击旁边的「打开文件夹」按钮。

然后下载 `Firefox-WinUI` 项目的主题压缩包并解压，将里面的 `chrome` 文件夹和 `user.js` 文件复制到配置文件夹中。

### 主题设置

最后在 `about:config` 页面中新建或修改以下条目。`Firefox-WinUI` 还提供了更多可调选项，有需要可以直接参考项目主页。

开启浏览器半透明效果：

- `widget.windows.mica`
- `widget.windows.mica.popups`（设置为 `1` 或 `2`）
- `browser.tabs.allow_transparent_browser`
- `uc.winui.more-acrylic`（在导航栏、书签栏和选中的标签页上添加亚克力效果）
- `uc.winui.acrylic-animations`（实验性的亚克力动画效果）

全部设置完成后重启浏览器，你的火狐就焕然一新并带上精致的半透明效果了，相信你也会爱上用火狐浏览器。
