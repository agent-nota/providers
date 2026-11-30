import { defineConfig } from 'vitest/config';

// 站点只对纯逻辑模块做单测，使用纯 Node 环境，不引入 DOM 模拟或组件渲染。
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});
