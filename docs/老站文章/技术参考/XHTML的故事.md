---
created: 2026-11-28 15:54:06
updated: 2026-11-28 16:32:33
weight: 0
---

XHTML（The Extensible Hyper Markup Language）（可扩展超文本标记语言）是在 HTML（Hyper Text Markup Language）4.0 的基础上，用 XML（The Extensible Markup Language）（可扩展标记语言）的规则对其进行扩展而产生。简单的说，建立 XHTML 的目的就是为了实现 HTML 向 XML 的过渡。

XHTML 是一门面向结构的语言，XHTML 的设计目的不是为了网页的最终表现，XHTML 主要用于对网页内容进行结构设计，其严谨的语法的利于浏览器进行解析处理，是一门面向文档结构的设计语言。

目前 XHTML 的使用标准也有三种应用方式：过渡的（Transitional），严格的（Strict），框架的（Frameset）。

- Transitional 方式代表一种松散过渡型的 XHTML 应用方式，允许用户使用一部分旧式的 HTML 标签来编写 XHTML 文档，以帮助用户慢慢适应 XHTML 的编写。
- Strict 方式是一种严格型的应用方式，在这种形式下 XHTML 不能使用任何样式表现的标签及属性。
- Frameset 方式是针对框架页的应用方式，如果使用框架式网页应当使用此方式。

良好的 XHTML 编写习惯

- 属性名称必需小写。如：\<a href="#"\>是正确，\<a HREF="#"\>是不允许的。
- 属性值必须使用双引号。如：\<a href="#"\>是正确，\<a HREF=#\>是不允许的。
- 不允许使用属性简写。如：\<input checked="checked"\>是正确，\<a checked \>是不允许的。
- 使用 id 替代 name。XHTML 规范提出使用 id 作为统一的名称标记，不在推荐使用 HTML 中的 name 属性。
- 必须使用结束标签。如：\<br /\>，\<p\>\</p\>是正确，\<br\>，\<p\>是不允许的。

推荐大家使用严格（Strict）的 XHTML，为什么？

1. 严格型的 XHTML 不能使用任何样式表现的标签及属性，这有助于结构和表现分离。
2. 严格型的 XHTML 编写习惯更加接近 XML 的编写习惯，这有助于我们快速适应结构化的文档设计。
3. 严格型的 XHTML 帮助我们从 HTML 平滑过渡 XML，并能与 XML 及其他程序语言之间良好的交互工作，帮助我们扩展其应用。
4. 与其学习过渡型的 XHTML，不如直接学习严格型的 XHTML 来得好，省了一步过程又能更接近 XML 的学习，对适应未来的标准更加得心应手（纯属个人意见）。

你认同吗？如果你还对严格型的 XHTML 的不是很了解…

作者：阿均 写于 2008-4-4 15：34
