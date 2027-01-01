import { Ajv } from 'ajv'
import schema from './event.schema.json' with { type: 'json' }

type Request = {
  action: 'cancel' | 'reschedule'
  reference: string
  result: 'completed' | 'declined'
}
export type SupportEvent = Request & { occurredAt: string }

const ajv = new Ajv({ strict: true })
ajv.addFormat('date-time', value => {
  const instant = new Date(value)
  return Number.isFinite(instant.getTime()) && instant.toISOString() === value
})
export const isEvent = ajv.compile<SupportEvent>(schema)

export function buildEvent(request: Request, clock: () => Date): SupportEvent {
  const event = {
    action: request.action,
    occurredAt: clock().toISOString(),
    reference: request.reference,
    result: request.result
  }
  if (!isEvent(event)) throw new Error('Invalid support event')
  return event
}

const fixed = (instant: string) => () => new Date(instant)
export const examples = [
  buildEvent({ action: 'cancel', reference: 'DEMO-K7Q2', result: 'completed' },
    fixed('2027-03-06T12:15:00Z')),
  buildEvent({ action: 'reschedule', reference: 'DEMO-K7Q2', result: 'completed' },
    fixed('2027-03-05T11:00:00Z')),
  buildEvent({ action: 'cancel', reference: 'DEMO-M4P9', result: 'declined' },
    fixed('2027-03-06T13:30:00Z'))
]
