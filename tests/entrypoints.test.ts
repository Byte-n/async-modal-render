import { describe, it, expect } from 'vitest'
import * as entry from '../src/index'

describe('entrypoints', () => {
  it('index.ts 应导出核心 API', () => {
    expect(entry.asyncModalRender).toBeTypeOf('function')
    expect(entry.useAsyncModalRender).toBeTypeOf('function')
    expect(entry.AsyncModalRenderProvider).toBeTruthy()
    expect(entry.useAsyncModalRenderContext).toBeTypeOf('function')
    expect(entry.AsyncModalRenderCancelError).toBeTypeOf('function')
    expect(entry.PersistentComponentConflictError).toBeTypeOf('function')
    expect(entry.withAsyncModalPropsMapper).toBeTypeOf('function')
  })

  it('types.ts 应可被运行时导入', async () => {
    const mod = await import('../src/core/types')
    expect(mod).toBeTruthy()
  })

  it('core 入口只暴露平台无关能力', async () => {
    const core = await import('../src/core')
    expect(core.asyncModalRender).toBeUndefined()
    expect(core.useAsyncModalRender).toBeTypeOf('function')
    expect(core.AsyncModalRenderProvider).toBeTruthy()
    expect(core.useAsyncModalRenderContext).toBeTypeOf('function')
    expect(core.AsyncModalRenderCancelError).toBeTypeOf('function')
  })

  it('react-native 入口与 core 一致', async () => {
    const [rn, core] = await Promise.all([import('../src/rn'), import('../src/core')])
    expect(Object.keys(rn).sort()).toEqual(Object.keys(core).sort())
    expect(rn.asyncModalRender).toBeUndefined()
  })
})
