// QuickFramework 的日志统一走全局 Log，插件脚本未生效时提供兜底实现。
// 该模块在 Application 的首个 import 位置引入，保证框架模块求值时 Log 已存在。
(globalThis as any)['Log'] = console;
