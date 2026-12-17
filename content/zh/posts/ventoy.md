---
aliases:
  - /tutorials/ventoy/
  - /zh/tutorials/ventoy/
title: 使用 ventoy 制作万能启动 U 盘
description: "用 Ventoy 把一个 U 盘做成多系统启动盘，直接复制多个 ISO 镜像，开机时再从菜单选择要启动的系统。文中还整理了系统镜像的下载渠道、PE 工具和校验镜像的方法。"
date: 2022-12-11
categories: [systems]
tags: [ventoy, windows, linux]
cover: https://images.unsplash.com/photo-1562408590-e32931084e23?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

经常装系统的同学应该对做启动盘非常的熟悉，毕竟每次安装系统的时候都必须制作启动盘。如果安装的系统和之前不一样，那么还得重新做一次启动盘。

有没有什么工具能够一次性搞定这个工作，从此告别制作启动盘的繁复步骤呢？还真有这么一个工具，这就是本文要介绍的*启动盘制作神器 ventoy*！

## 下载 ventoy

虽然官网也可以下载，但是速度很慢，推荐通过码云的[链接](https://gitee.com/longpanda/Ventoy/releases/)来下载。下载时候就选择带着 windows 标志的压缩包。

![下载](https://files.seeusercontent.com/2026/12/05/Y1sn/image.avif)

下载完成后解压文件，找到*Ventoy2Disk.exe*，即可启动 ventoy 主程序。

## 功能介绍

打开 ventoy，应该会看到类似下图的界面。

- 菜单栏可以设置一些功能项。
- 设备部分列出了当前的 U 盘设备，如果没有显示出来的话，可以重插一下，然后按右边的刷新按钮看看。
- 设备下面的部分列出了当前本地的 ventoy 版本和 U 盘里安装的 ventoy 版本。如果下载了新版的 ventoy，点击下面的*升级按钮*就可以更新 U 盘里的版本了。

![ventoy](https://files.seeusercontent.com/2026/12/05/2yuK/image.avif)

## 开始使用

### 制作启动盘

首先将你的 U 盘插上去，打开 ventoy。如果第一次使用的话，应该只会显示出本地 ventoy 的版本。

点击*配置选项*菜单，选中*安全启动支持*，然后点击下面的安装按钮，即可将 U 盘制作为 ventoy 启动盘。**注意该操作会清除 U 盘上的所有数据，在操作之前请确保 U 盘里没有重要数据。**

![安装到U盘](https://files.seeusercontent.com/2026/12/05/No8o/image.avif)

如果之前已经安装了 ventoy，要升级的话，就不用担心了，ventoy 升级的时候不会影响本地数据，可以直接升级。

### 添加系统镜像

好了，现在 ventoy 启动盘已经制作完成了。就这？**没错，就是这么简单！**

现在打开文件管理器，你应该会看到一个名为*ventoy*的 U 盘。这就是你的启动盘。

接下来要做的事情很简单，将你需要的所有系统镜像文件（后缀名`.iso`）直接复制到 U 盘中就行了。你可以同时放置 win7、win10、win11、PE 等多个版本的 Windows 系统，甚至连 linux 也可以放进去，ventoy 全部都支持！以后在也不需要频繁制作系统启动盘了！

而且 U 盘里也不仅能放镜像文件，你完全可以将它当做一个普通 U 盘使用，在里面存放音乐、视频、资料等等。只有当电脑重启，并将 U 盘作为第一启动项时，它才会作为启动盘使用。

### 启动

重启电脑进入 BIOS，将 ventoy 设置为第一启动项。然后就可以进入 ventoy 的启动界面。这里会列出所有 ventoy 里面的系统镜像。按光标键选择要启动的镜像，再按回车就可以启动系统镜像了。

![ventoy](https://www.ventoy.net/static/img/screen/screen_bios2.png)

## 扩展阅读

### 系统下载

推荐到[msdn 我告诉你](https://next.itellyou.cn/)上下载 windows 镜像文件，这里列出的都是微软原版镜像文件，无修改，安全可靠。由于 Win7、Win8 等系统均已停止支持，所以目前只推荐下载和安装 Win10 和 Win11 系统。

![os list](https://files.seeusercontent.com/2026/12/05/xT2q/image.avif)

点击系统图标，就可以切换到信息界面，下方就提供了下载链接。使用 BT 下载软件即可下载原版系统镜像资源。这里推荐下载*business 版*，安装的时候选择专业版，功能上和零售版的专业版一样，但是激活更加方便。

![系统下载](https://files.seeusercontent.com/2026/12/05/2bBo/image.avif)

下载完成后，将系统镜像放入 ventoy 启动盘里，就可以启动了。下载完成后，推荐先校验一下镜像文件，确保文件无误后再安装。

### PE 系统

PE 系统是一种精简的 Windows 系统，一般会附带大量系统检测和修复工具，常见于系统修理和维护用途。如果是经常装机的朋友，建议常备一个 PE 系统，用到了会很方便。

市面上有很多 PE 系统，但是很多都带有捆绑和恶意软件。这里推荐两个 PE 系统，我个人都使用过，没什么问题。**直接从我这里的链接点进去就行，不要从百度搜索，如果要从百度搜索记得看网址，只有网址一样才是正确的网站！**

- [优启通](https://www.upe.net/)，强烈推荐，我一直在用
- [微 PE](https://www.wepe.com.cn/)，这个 PE 也不错，但是更新比较慢

以优启通为例，下载后打开会显示类似的界面。默认情况下优启通会将 U 盘整个作为启动盘来制作。不过既然我们用了 ventoy，就不需要它的默认行为了。将他也打包成 ISO 文件扔进 U 盘就行。

办法很简单，切换到「生成 ISO」标签页，点击「生成 ISO」按钮，然后将生成的 ISO 文件放入 ventoy，以后就可以通过 ventoy 启动 PE 了。

![生成ISO](https://files.seeusercontent.com/2026/12/05/xfB7/image.avif)

### 校验镜像

下载系统镜像等比较大的文件的时候，下载提供方通常会提供一组校验码，看起来好像一串随机字符串，他的作用是确认下载的文件是否完整准确。现在的网络条件比较好，下载出错的概率比较低，但是仍然可能出现传输问题，导致下载文件出错。为了稳妥起见，如果官方提供了校验码的话，下载完成后最好校验一下，确保文件没有错误。如果文件出错的话，只能重新下载。

这里推荐使用图形化工具[fhash](https://apps.microsoft.com/detail/9p4clcrv93dq?hl=zh-cn&gl=TW)，直接从微软商店安装。安装完成后，将要校验的大文件拖入，等计算结果出来以后，和官方提供的校验码对比一下，如果完全一样的话，就说明文件没问题。MD5、SHA1 和 SHA256 都是校验算法的一种，只要比对其中之一即可。

![fhash](https://store-images.s-microsoft.com/image/apps.16986.14595527768898469.c25b2aed-5c60-4e71-b5d8-67f46c353307.a04087f4-8e50-4e07-bec9-9229b706d158)

### 系统激活

如果你接受了我上面的建议，下载了商业版系统的话，那么激活起来无需任何第三方激活工具，仅需要下面一条命令即可。

命令需要管理员权限执行，请在开始菜单输入`cmd`搜索，然后右键以管理员权限方式打开命令提示符窗口。

然后依次复制以下两条命令，每条命令输入完成后记得按回车才能执行！

```cmd
slmgr /skms kms.03k.org
slmgr /ato
```

![系统激活](https://files.seeusercontent.com/2026/12/05/c0hW/image.avif)
