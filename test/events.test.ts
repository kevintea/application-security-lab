import { expect, test } from 'vitest'
import { buildEvent, isEvent, examples } from '../src/events.ts'

const clock = () => new Date('2027-03-06T09:15:00-03:00')
const cancellation = { action: 'cancel', reference: 'DEMO-K7Q2', result: 'completed' } as const
const expected = { ...cancellation, occurredAt: '2027-03-06T12:15:00.000Z' }

test('C1 · The same reference distinguishes rescheduling from cancellation', () => {
  expect(examples).toContainEqual(expected)
  expect(examples).toContainEqual({
    ...expected, action: 'reschedule', occurredAt: '2027-03-05T11:00:00.000Z'
  })
  expect(examples.every(event => isEvent(event))).toBe(true)
})

test('C2 · A declined cancellation is separate from a completed one', () => {
  expect(examples).toContainEqual({
    action: 'cancel', reference: 'DEMO-M4P9', occurredAt: '2027-03-06T13:30:00.000Z', result: 'declined'
  })
})

test('C3 · The clock yields a reproducible UTC instant', () => {
  expect(buildEvent(cancellation, clock)).toStrictEqual(expected)
  expect(isEvent({ ...expected, occurredAt: '2027-02-30T11:00:00.000Z' })).toBe(false)
  expect(isEvent({ ...expected, occurredAt: '2027-03-06T09:15:00-03:00' })).toBe(false)
})

test('C4 · Contact details and free text stay out of the event', () => {
  for (const action of ['cancel', 'reschedule'] as const) {
    for (const result of ['completed', 'declined'] as const) {
      const booking = {
        action, result, reference: 'DEMO-K7Q2',
        email: 'sample@example.org', phone: 'demo', note: 'Fictional note'
      }
      const event = buildEvent(booking, clock)
      const minimal = { ...expected, action, result }
      expect(event).toStrictEqual(minimal)
      expect(JSON.parse(JSON.stringify(event))).toStrictEqual(minimal)
      expect(isEvent({ ...event, note: booking.note })).toBe(false)
    }
  }
})

test('C5 · Exactly four required fields, all with controlled values', () => {
  for (const key of Object.keys(expected)) {
    const partial: Record<string, unknown> = { ...expected }
    delete partial[key]
    expect(isEvent(partial)).toBe(false)
    expect(isEvent({ ...expected, [key]: 'unlisted' })).toBe(false)
  }
  expect(() => buildEvent({ ...cancellation, reference: 'sample@example.org' }, clock))
    .toThrow(/^Invalid support event$/)
})
