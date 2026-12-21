import { describe, expect, it } from 'vitest'
import { dollarsText, isEmail, parseDollars, parseProbability, websiteLink } from './input'

it('reads dollars exactly', () => {
  expect(parseDollars('$12,500.50')).toEqual({ cents: 1_250_050 })
  expect(parseDollars('0.29')).toEqual({ cents: 29 })
  expect(parseDollars('.5')).toEqual({ cents: 50 })
  expect(parseDollars('1.1')).toEqual({ cents: 110 })
  expect(parseDollars('  ')).toEqual({ cents: 0 })
  for (const bad of ['-1', '1.234', 'lots', '1.2.3', '.', '1000000000.01'])
    expect(parseDollars(bad)).toHaveProperty('error')
})

it('writes a value the way it can be read back', () => {
  for (const cents of [0, 5, 1_250_000, 1_250_050]) expect(parseDollars(dollarsText(cents))).toEqual({ cents })
  expect(dollarsText(1_250_050)).toBe('12,500.50')
})

it('reads probabilities', () => {
  expect(parseProbability('0')).toBe(0)
  expect(parseProbability('100')).toBe(100)
  for (const bad of ['', '101', '-1', '12.5', 'half']) expect(parseProbability(bad)).toBeNull()
})

it('recognizes email addresses', () => {
  expect(isEmail('ana.b+c@mail.example.co.uk')).toBe(true)
  for (const bad of ['ana', 'ana@example', '@example.com', 'a b@example.com', 'ana@example..com'])
    expect(isEmail(bad)).toBe(false)
})

describe('websites', () => {
  it('opens only ordinary web addresses', () => {
    expect(websiteLink('example.com')).toBe('https://example.com/')
    expect(websiteLink('http://example.com/a')).toBe('http://example.com/a')
    expect(websiteLink('example.com:8080')).toBe('https://example.com:8080/')
    for (const bad of [
      'javascript:alert(1)',
      'javascript:1',
      'data:text/html,x',
      'ftp://example.com',
      'nonsense',
      'two words.com',
    ]) {
      expect(websiteLink(bad)).toBeNull()
    }
  })
})
