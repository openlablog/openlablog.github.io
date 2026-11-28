---
created: 2026-11-28 15:54:06
updated: 2026-11-28 16:32:33
weight: 0
---

ul 和 ol 的默认样式是什么呢？不同浏览器设置其默认样式又是什么呢？我们来测试一下。

我们测试网页中写上样式：`ul{ border:1px solid #000000;}`，打开如下图：

![](assets/ul和ol的默认样式/ul-ol-4-2-2-a.png)

从上图看出 Firefox和 IE、Opera的不同，怎么会这样？是不是 list-style-position的值不同？是不是 Firefox的 ul和 ol的 list-style-position的值是 inside，所以列表符号在 ul和 ol是内部，也就是在边框里面；而 IE和 Opera的值是 outside，所以列表符号在边框外面。

`我们改一下样式表：ul,ol{border:1px solid #000000; list-style-position:outside;}，打开如下图：`

![](assets/ul和ol的默认样式/ul-ol-4-2-2-c.png)

完全没有变化。什么！不用急。

`我们再改一下样式表：ul,ol{border:1px solid #000000; list-style-position:inside;}，打开如下图：`

![](assets/ul和ol的默认样式/ul-ol-4-2-2-b.png)

所有列表符号都向右边移动，说明 list-style-position 的值都是 outside。

比较上面三图片：我们改了二次样式表都没能让它们有相同的效果，只知道它们的 list-style-position 的值都是 outside，而 Firefox 浏览器的 ul 和 ol 列表符号一直在边框里面，而 IE 和 Opera 却可以变化，难道没有办法让 Firefox 改变吗？怎样才能做到一样？我们改变一下思路，从…

[请转下一页：ul和ol的默认样式（续）](ul和ol的默认样式（续）.md)

作者：阿均 写于 2008-4-2 14：00
