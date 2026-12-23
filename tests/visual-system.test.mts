import assert from 'node:assert/strict'
import test from 'node:test'
import { formatClock } from '../src/components/format-clock.ts'

test('wspólny format licznika zachowuje minuty, zera i dłuższe sesje', () => {
  assert.equal(formatClock(0), '00:00')
  assert.equal(formatClock(6), '00:06')
  assert.equal(formatClock(66), '01:06')
  assert.equal(formatClock(600), '10:00')
})
