import { describe, expect, it } from 'vitest'
import {
  buildPresentationQuery,
  parsePresentationQuery,
  withoutPresentationSelection,
} from '../presentationQuery'

describe('parsePresentationQuery', () => {
  it('parses floor and apartment', () => {
    expect(parsePresentationQuery({ floor: '2', apartment: 'A-2-1' })).toEqual({
      floorNumber: 2,
      apartmentId: 'A-2-1',
    })
  })

  it('parses ground floor', () => {
    expect(parsePresentationQuery({ floor: '0' }).floorNumber).toBe(0)
  })

  it('returns nulls for empty query', () => {
    expect(parsePresentationQuery({})).toEqual({ floorNumber: null, apartmentId: null })
  })

  it('ignores invalid floor', () => {
    expect(parsePresentationQuery({ floor: 'abc' }).floorNumber).toBeNull()
    expect(parsePresentationQuery({ floor: '1.5' }).floorNumber).toBeNull()
  })

  it('takes first value from repeated params', () => {
    expect(parsePresentationQuery({ floor: ['3', '4'] }).floorNumber).toBe(3)
  })

  it.each([{ floor: '   ' }, { floor: ['   ', '0'] }])(
    'ignores a blank floor (%j)',
    ({ floor }) => {
      expect(parsePresentationQuery({ floor }).floorNumber).toBeNull()
    },
  )

  it.each([
    ['0', 0],
    ['12', 12],
    [' 2 ', 2],
    ['1.5', null],
    ['1e0', null],
    ['0x1', null],
  ])('parses the floor parameter %j as %j', (floor, expectedFloor) => {
    expect(parsePresentationQuery({ floor }).floorNumber).toBe(expectedFloor)
  })

  it.each(['', '   ', '\t\n', null])(
    'ignores blank apartment parameter %j and preserves the ground floor',
    (apartment) => {
      expect(parsePresentationQuery({ floor: '0', apartment })).toEqual({
        floorNumber: 0,
        apartmentId: null,
      })
    },
  )
})

describe('buildPresentationQuery', () => {
  const floor = { floorNumber: 1 }
  const apartment = { id: 'A-1-2' }

  it('returns empty query without floor', () => {
    expect(buildPresentationQuery({})).toEqual({})
  })

  it('builds floor query', () => {
    expect(buildPresentationQuery({ floor })).toEqual({ floor: 1 })
  })

  it('builds floor and apartment query', () => {
    expect(buildPresentationQuery({ floor, apartment })).toEqual({
      floor: 1,
      apartment: 'A-1-2',
    })
  })
})

describe('withoutPresentationSelection', () => {
  it('removes selection keys while preserving unrelated query values', () => {
    const query = Object.freeze({
      floor: '0',
      apartment: 'A-0-3',
      utm_source: 'newsletter',
      tag: ['a', 'b'],
      preview: null,
    })

    expect(withoutPresentationSelection(query)).toStrictEqual({
      utm_source: 'newsletter',
      tag: ['a', 'b'],
      preview: null,
    })
  })
})
