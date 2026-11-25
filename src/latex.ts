import type { Formula } from './types'

const metadata = /\\(?:label|tag|eqref|ref)\{([^{}]+)\}/g
const mathBlocks = /\\begin\{(equation|align|gather)(\*?)\}([\s\S]*?)\\end\{\1\2\}|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$/g
const greek = /^(?:var)?(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|omicron|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)$/
const prose = /\\(?:text|operatorname|mathrm|begin|end)\s*\{[^{}]*\}/g

export function symbolsOf(latex: string) {
  const tokens = latex.replace(metadata, '').replace(prose, '').match(/\\[A-Za-z]+|\\[^A-Za-z]|[A-Za-z]/g) ?? []
  return [...new Set(tokens.filter(token => token.length === 1 || greek.test(token.slice(1))))]
}

export function explicitTargets(formula: Formula, formulas: Formula[]) {
  const keys = new Set([
    ...(formula.refs ?? []),
    ...Array.from((formula.latex + ' ' + (formula.description ?? '')).matchAll(/\\(?:eqref|ref)\{([^{}]+)\}/g), m => m[1]),
  ])
  return formulas.filter(target => target.id !== formula.id && (keys.has(target.id) || keys.has(target.label ?? '')))
}

function splitRows(latex: string) {
  const rows: string[] = []
  let depth = 0
  let nested = 0
  let start = 0
  let row = ''
  for (const match of latex.matchAll(/\\begin\{[^{}]+\}|\\end\{[^{}]+\}|\\\\(?:\[[^\]]*\])?|\\[{}&]|[{}&]/g)) {
    const token = match[0]
    if (token === '{') depth++
    if (token === '}') depth--
    if (token.startsWith('\\begin')) nested++
    if (token.startsWith('\\end')) nested--
    if (depth === 0 && nested === 0 && (token === '&' || token.startsWith('\\\\'))) {
      row += latex.slice(start, match.index)
      start = match.index + token.length
      if (token !== '&') { rows.push(row); row = '' }
    }
  }
  return [...rows, row + latex.slice(start)]
}

export function parseLatex(input: string, start = 1, raw = true): Formula[] {
  const source = input.replace(/(?<!\\)%[^\n]*/g, '').trim()
  const rows = [...source.matchAll(mathBlocks)].flatMap(match =>
    match[1] === 'align' || match[1] === 'gather' ? splitRows(match[3]) : [match[3] ?? match[4] ?? match[5]],
  )
  const equations = rows.length ? rows : raw ? [source] : []
  return equations.map(latex => latex.trim()).filter(Boolean).map((latex, index) => ({
    id: crypto.randomUUID(),
    label: /\\label\{([^{}]+)\}/.exec(latex)?.[1],
    number: /\\tag\{([^{}]+)\}/.exec(latex)?.[1] ?? String(start + index),
    latex: latex.replace(/\\(?:nonumber|notag)\b/g, '').trim(),
  }))
}

export function displayLatex(latex: string, formulas: Formula[]) {
  return latex.replace(/\\(?:label|tag)\{[^{}]+\}/g, '').replace(/\\(eqref|ref)\{([^{}]+)\}/g,
    (_, kind, label) => {
      const number = formulas.find(formula => formula.label === label)?.number ?? '?'
      const safe = number.replace(/[^a-zA-Z0-9.\-?]/g, '')
      return kind === 'eqref' ? '\\text{(' + safe + ')}' : '\\text{' + safe + '}'
    })
}
