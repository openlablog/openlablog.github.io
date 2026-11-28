---
created: 2026-11-28 15:54:06
updated: 2026-11-28 16:21:14
weight: 0
---

看看 CSS 对 overflow 定义：检索或设置当对象的内容超过其指定高度及宽度时如何管理内容。所有对象的默认值是 visible，除了 textarea 对象和 body 对象的默认值是 auto。有四个取值：

- visible：默认值。不剪切内容也不添加滚动条。假如显式声明此默认值，对象将以包含对象的 window 或 frame 的尺寸裁切。并且 clip 属性设置将失效
- auto：在必需时对象内容才会被裁切或显示滚动条
- hidden：不显示超过对象尺寸的内容
- scroll：总是显示滚动条

示例一：请选择 overflow：

- auto
- visible
- hidden
- scroll

```css
* {
    font-family:
        verdana, geneva, lucida, 'lucida grande', arial, helvetica, sans-serif;
}
.centered {
    display: block;
    margin-left: auto;
    margin-right: auto;
}
.tophalf {
    display: block;
    margin: 0px;
    width: 100%;
    background-color: #ffffff;
}
.topcontainer {
    margin: 0px;
    padding-left: 4px;
    padding-top: 4px;
    padding-bottom: 0px;
    border-bottom: dashed 1px #000000;
    width: 100%;
    height: 120px;
    position: fixed;
    top: 0px;
    left: 0px;
    background-color: #ffffff;
}
.bottomportion {
    display: block;
    margin-left: auto;
    margin-right: auto;
}
a:visited {
    color: #0000ff;
}
a:link {
    color: #0000ff;
}
a:hover {
    color: #0000ff;
}
.fff {
    position: absolute;
    float: right;
    right: 50px;
}
.results {
    margin-left: 1px;
    font-size: 0.97em;
    width: 25%;
}
.viewing {
    position: absolute;
    bottom: 1px;
    right: 1px;
    font-size: 0.8em;
}
.dispopenfp {
    background-color: #ffffff;
    position: fixed;
    right: 10px;
    top: 25px;
    width: 72%;
    height: 75%;
    margin-right: 2px;
    margin-top: 100px;
    border: solid 1px;
}
.nodisp {
    display: none;
}
#openfp {
    position: fixed;
}
```

示例二：上面示例一中的代码是来自网站 www.myipneighbors.com 的主页样式表，样式表下载地址：http://www.myipneighbors.com/stie.css。在文章：[究竟我的虚拟主机上有几个网站](../../建站路程/究竟我的虚拟主机上有几个网站.md) 中说到的要实现的效果如下图：

![](assets/溢出之overflow/virtualhost-site-5-2-c.png) 图 1

将上图左边的 DIV 布局的属性 overflow 的值设计为 auto，还有不要忘记设计 DIV 布局的宽度和高度。查看其主页的源代码，找到要设计的 DIV 布局的样式选择符是：class = "bottomportion"，然后在其样式表是找到 “.bottomportion” 修改代码。效果实现代码如下：

```css
.bottomportion {
    display: block;
    margin-left: auto;
    margin-right: auto;
    /* 以下是添加的代码 */
    height: 550px;
    width: 28%;
    overflow: scroll;
    position: absolute;
    left: 0px;
    top: 120px;
    /* end */
}
```

![](assets/溢出之overflow/overflow-5-11-a.png)修改后保存 CSS 文件。

打开 IE 浏览器，依次点击菜单栏上的选项：“工具” - “Internet 选项” - 常规选卡上的按钮“辅助功能” - 勾选“使用样式表编排文档格式” 选项 - 点击“浏览”按钮打开 CSS 文件 - 保存后退出。接着按照文章：[究竟我的虚拟主机上有几个网站](../../建站路程/究竟我的虚拟主机上有几个网站.md) 中讲到的步骤操作，出现的效果将如图 1 所示。本文所提到的 CSS 完整样式表下载：[stie.rar](assets/溢出之overflow/stie.rar)

作者：阿均 写于 2008-5-11 11：56
