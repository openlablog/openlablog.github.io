---
created: 2026-11-27 18:17:52
updated: 2026-11-27 18:19:39
weight: 0
---

看看 CSS 对 overflow 定义：检索或设置当对象的内容超过其指定高度及宽度时如何管理内容。所有对象的默认值是 visible，除了 textarea 对象和 body 对象的默认值是 auto。有四个取值：

- visible：默认值。不剪切内容也不添加滚动条。假如显式声明此默认值，对象将以包含对象的 window 或 frame 的尺寸裁切。并且 clip 属性设置将失效
- auto：在必需时对象内容才会被裁切或显示滚动条
- hidden：不显示超过对象尺寸的内容
- scroll：总是显示滚动条

示例二：上面示例一中的代码是来自网站 www.myipneighbors.com 的主页样式表，样式表下载地址：http://www.myipneighbors.com/stie.css。在文章：究竟我的虚拟主机上有几个网站中说到的要实现的效果如下图：

![](assets/溢出之overflow/file-88462659-1dd9-476f-b75a-4d87df198d71.png)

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

![](assets/溢出之overflow/file-783e2c55-d533-47a6-aed4-c0872bd2c2c7.png)

修改后保存 CSS 文件。

打开 IE 浏览器，依次点击菜单栏上的选项：“工具” - “Internet 选项” - 常规选卡上的按钮“辅助功能” - 勾选“使用样式表编排文档格式” 选项 - 点击“浏览”按钮打开 CSS 文件 - 保存后退出。接着按照文章：究竟我的虚拟主机上有几个网站中讲到的步骤操作，出现的效果将如图 1 所示。
