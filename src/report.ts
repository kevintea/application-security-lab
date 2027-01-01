import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { examples } from './events.ts'
import schema from './event.schema.json' with { type: 'json' }

type Check = { title: string, status: string }
function runChecks(): Check[] {
  const folder = mkdtempSync(join(tmpdir(), 'booking-contract-'))
  try {
    const file = join(folder, 'vitest.json')
    execFileSync(process.execPath, [
      'node_modules/vitest/vitest.mjs', 'run', '--reporter=default', '--reporter=json',
      '--outputFile.json=' + file
    ], { stdio: 'inherit' })
    const report = JSON.parse(readFileSync(file, 'utf8'))
    const checks: Check[] = report.testResults.flatMap((suite: { assertionResults: Check[] }) =>
      suite.assertionResults.map(({ title, status }) => ({ title, status })))
    if (!report.success || !checks.length || checks.some(check => check.status !== 'passed')) {
      throw new Error('Contract evidence is incomplete')
    }
    return checks
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

const checks = runChecks()
const json = (data: unknown) => JSON.stringify(data, null, 2) + '\n'
const download = (name: string, label: string, data: unknown) =>
  `<a download="${name}" href="data:application/json;charset=utf-8,${encodeURIComponent(json(data))}">${label}</a>`
const artifacts = [
  { name: 'events.json', label: 'All events', data: examples },
  { name: 'event.schema.json', label: 'JSON Schema', data: schema },
  { name: 'contract.json', label: 'Test report', data: checks }
]
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const fields = Object.entries(schema.properties).map(([field, rule]) =>
  `<div><dt>${field}</dt><dd>${escape(rule.description)}</dd></div>`).join('\n')

const choices = examples.map(({ action, result }) =>
  result === 'declined' ? 'Declined request' : action === 'cancel' ? 'Cancellation' : 'Reschedule')
const radios = choices.map((label, i) => `<label>
  <input type="radio" name="scenario" id="s${i}" ${i === 0 ? 'checked' : ''}>${label}</label>`)
const cases = examples.map((event, i) => {
  const cancel = event.action === 'cancel'
  const question = cancel ? 'Was the booking cancelled?' : 'Did the date change go through?'
  const answer = event.result === 'declined' ? 'No. The cancellation was declined'
    : cancel ? 'Yes. The booking was cancelled' : 'Yes. The date change was completed'
  const time = new Date(event.occurredAt).toUTCString().replace('GMT', 'UTC')
  return `<article aria-label="${choices[i]}" class="case-${i}">
    <div class="answer"><p class="tag">Support request · ${event.reference}</p>
      <h2>${question}</h2><p>${answer} on <strong>${time}</strong>.</p>
      <p class="omit">Email, phone and passenger notes stay out of the record. None helps answer this question.</p>
    </div>
    <div class="payload"><h3>Support event <span>JSON</span></h3>
      <pre>${escape(json(event).trimEnd())}</pre>
      ${download(event.reference + '-' + event.action + '.json', 'Download this event ↓', event)}
    </div></article>`
})

const html = readFileSync('src/template.html', 'utf8')
  .replace('<!-- css -->', () => readFileSync('src/style.css', 'utf8'))
  .replace('<!-- radios -->', () => radios.join('\n'))
  .replace('<!-- cases -->', () => cases.join('\n'))
  .replace('<!-- fields -->', () => fields)
  .replace('<!-- downloads -->', () => artifacts.map(a => download(a.name, a.label, a.data)).join('\n'))
  .replace('<!-- tests -->', () => checks.map(({ title, status }) =>
    `<li><strong>${escape(status)}</strong> ${escape(title)}</li>`).join('\n'))

mkdirSync('reports', { recursive: true })
for (const { name, data } of artifacts) writeFileSync(join('reports', name), json(data))
writeFileSync('reports/index.html', html)
console.log('Open reports/index.html to compare synthetic events.')
