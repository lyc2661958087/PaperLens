import test from 'node:test'
import assert from 'node:assert/strict'
import { parseLatex, symbolsOf, explicitTargets } from '../src/latex.ts'
import { contrastRatio, transformPixel } from '../src/visualMath.ts'
import { figureMatches, normalizedRect } from '../src/coordinates.ts'

test('matches English subfigures and Chinese references with canonical keys', () => {
  assert.deepEqual([...figureMatches('Fig. 3(a), Table I, 图 2 和表 3')].map(x => x.key), ['figure:3', 'table:I', 'figure:2', 'table:3'])
})
test('normalizes a reversed rectangle independent of scale', () => {
  assert.deepEqual(normalizedRect([200, 300], [100, 100], 400, 400), { x: 0.25, y: 0.25, w: 0.25, h: 0.5 })
})
test('extracts numbered environments with equation labels and references', () => {
  const source = String.raw`See \eqref{eq:a}.
\begin{equation} x = y \label{eq:a} \end{equation}
\begin{align} z&=x \label{eq:b} \\ w&=z+\eqref{eq:a}\end{align}`
  const equations = parseLatex(source)
  assert.deepEqual(equations.map(eq => eq.number), ['1', '2', '3'])
  assert.deepEqual(symbolsOf(equations[2].latex), ['w', 'z'])
  assert.deepEqual(explicitTargets(equations[2], equations).map(eq => eq.label), ['eq:a'])
})
test('ignores presentation commands and prose when extracting symbols', () => {
  assert.deepEqual(symbolsOf(String.raw`\mathbb{E}[r(s,a)+\gamma V(s')]\text{ for all states}`), ['E', 'r', 's', 'a', '\\gamma', 'V'])
  assert.deepEqual(symbolsOf(String.raw`\begin{aligned}x&=y\\z&=2\end{aligned}`), ['x', 'y', 'z'])
})
test('preserves alignment inside nested environments and imports display blocks in order', () => {
  const equations = parseLatex(String.raw`
    \[x=1\]
    \begin{align}y &= 2\\z &= \begin{matrix}a&b\\c&d\end{matrix}\end{align}
    \begin{equation}\begin{aligned}p&=q\\r&=s\end{aligned}\end{equation}
  `)
  assert.equal(equations.length, 4)
  assert.equal(equations[0].latex, 'x=1')
  assert.equal(equations[1].latex, 'y = 2')
  assert.match(equations[2].latex, /a&b/)
  assert.match(equations[3].latex, /p&=q/)
})
test('calculates WCAG contrast from linear sRGB', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21)
  assert.equal(contrastRatio('#286247', '#286247'), 1)
  assert.ok(Math.abs(contrastRatio('#777777', '#ffffff') - 4.478) < 0.002)
})
test('simulates grayscale and retains white in deficiency modes', () => {
  const channels = transformPixel([255, 0, 0], 'gray')
  assert.ok(channels[0] === channels[1] && channels[1] === channels[2])
  assert.deepEqual(transformPixel([255, 255, 255], 'deutan').map(Math.round), [255, 255, 255])
})
