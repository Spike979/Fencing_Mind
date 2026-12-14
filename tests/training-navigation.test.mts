import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTrainingNavigation } from '../src/modules/training-navigation.ts'

function setup() {
  const calls: string[] = []
  let atGuard = true
  const guard = createTrainingNavigation({
    atGuard: () => atGuard,
    back(then) { calls.push('back'); atGuard = false; then?.() },
    forward() { calls.push('forward'); atGuard = true },
    restore() { calls.push('restore'); atGuard = true },
    navigate(url) { calls.push(url) },
    applyCurrent() { calls.push('apply') },
    unbind() { calls.push('unbind') },
  })
  guard.subscribe(() => calls.push('confirm'))
  return {
    guard, calls,
    browserBack() { atGuard = false; guard.ask({ kind: 'back' }) },
  }
}

test('Wstecz prosi o decyzję, a potwierdzenie wykonuje dalszą nawigację tylko raz', () => {
  const { guard, calls, browserBack } = setup()
  browserBack()
  assert.deepEqual(calls, ['confirm'])
  guard.leave()
  guard.finish()
  assert.deepEqual(calls, ['confirm', 'unbind', 'back'])
  assert.equal(guard.isActive(), false)
})

test('anulowanie Wstecz utrzymuje ochronę i przywraca jeden istniejący wpis historii', () => {
  const { guard, calls, browserBack } = setup()
  browserBack()
  guard.cancel()
  assert.equal(guard.isActive(), true)
  browserBack()
  guard.cancel()
  assert.deepEqual(calls, ['confirm', 'forward', 'confirm', 'forward'])
})

test('anulowana nawigacja wewnętrzna nie zmienia trasy, potwierdzona otwiera cel', () => {
  const { guard, calls } = setup()
  guard.ask({ kind: 'link', url: '#/historia' })
  guard.cancel()
  guard.ask({ kind: 'link', url: '#/historia' })
  guard.leave()
  assert.deepEqual(calls, ['confirm', 'confirm', 'unbind', 'back', '#/historia'])
})

test('anulowanie zmiany bezpośrednio w hashu przywraca trasę sesji', () => {
  const { guard, calls } = setup()
  guard.ask({ kind: 'hash', url: '#/historia' })
  guard.cancel()
  assert.deepEqual(calls, ['confirm', 'restore'])
  assert.equal(guard.isActive(), true)
})
