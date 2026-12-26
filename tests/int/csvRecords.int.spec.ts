import { describe, expect, it } from 'vitest'
import { CsvRecords, splitCsv } from '../../src/lib/csvRecords'
import { detectDataset, listReader } from '../../src/lib/dldDatasets'

const read = (text: string, width: number) => {
  const r = new CsvRecords(',', width)
  const rows = text.split('\n').map((l) => r.push(l)).filter(Boolean)
  r.end()
  return { rows, bad: r.bad }
}

describe('CsvRecords', () => {
  it('keeps line breaks and stray quotes inside a fully quoted row', () => {
    const { rows, bad } = read('"1","tower (a):\n3 floors\n\n10 floors"","Al Wasl",""\n"2","G+6 " Residential","Airport City","5"', 4)
    expect(rows).toEqual([['1', 'tower (a):\n3 floors\n\n10 floors"', 'Al Wasl', ''], ['2', 'G+6 " Residential', 'Airport City', '5']])
    expect(bad).toBe(0)
  })
  it('reads ordinary CSV with quotes only where needed', () => {
    expect(read('1,"a, b",c\n2,"x\ny",z', 3).rows).toEqual([['1', 'a, b', 'c'], ['2', 'x\ny', 'z']])
  })
  it('is not fooled by an ordinary first row that starts with quoted values', () => {
    expect(read('"a","b",3,4,5\n6,7,8,9,10', 5).rows).toEqual([['a', 'b', '3', '4', '5'], ['6', '7', '8', '9', '10']])
  })
  it('counts a row that never ends', () => {
    expect(read('"1","a","b"\n"2","cut', 3)).toEqual({ rows: [['1', 'a', 'b']], bad: 1 })
  })
})

describe('DLD projects file', () => {
  it('accepts the short column names (PROJECT_AR, CNT_UNIT)', () => {
    const heads = splitCsv('PROJECT_NUMBER,PROJECT_AR,DEVELOPER_NUMBER,DEVELOPER_AR,PROJECT_STATUS,AREA_AR,CNT_UNIT', ',')
    expect(detectDataset(heads)).toBe('project')
    const r = listReader('project', heads)
    expect(r.ok).toBe(true)
    expect(r.read(['7', 'P', '9', 'D', 'ACTIVE', 'A', '59'])).toMatchObject({ number: '7', name: 'P', text: { developer: 'D', area: 'A' }, plain: { units: '59' } })
  })
})
