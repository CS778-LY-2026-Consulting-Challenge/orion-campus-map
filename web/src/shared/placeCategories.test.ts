import { describe, expect, it } from 'vitest'
import { classifyRoom } from './placeCategories'

// Made-up records in the source's shape; no University data.
const source = (type: string, categories: string[] = [], name = 'Room 101') => ({ name, type, categories })

describe('classifyRoom (#300 first release)', () => {
  it('maps each source type to its subtype and fallback group', () => {
    expect(classifyRoom(source('Study spaces'), 3)).toEqual({ subtype: 'study', groups: ['learning'] })
    expect(classifyRoom(source('Lab-Music'), 3)).toEqual({ subtype: 'music', groups: ['learning'] })
    expect(classifyRoom(source('Squat'), 3)).toEqual({ subtype: 'toilet', groups: ['toilets'] })
    expect(classifyRoom(source('Health and counselling'), 3)).toEqual({ subtype: 'health', groups: ['services'] })
    expect(classifyRoom(source('Bike Store'), 3)).toEqual({ subtype: 'bike-storage', groups: ['parking'] })
    expect(classifyRoom(source('Pharmacy', ['Shopping']), 3)).toEqual({ subtype: 'pharmacy', groups: ['shopping'] })
  })

  it('keeps protected purposes out of learning spaces', () => {
    expect(classifyRoom(source('Student spaces', ['Learning spaces']), 3)).toEqual({ subtype: 'community', groups: ['things-to-do'] })
    expect(classifyRoom(source('Disability services', ['Learning spaces']), 3)).toEqual({ subtype: 'disability-support', groups: ['services'] })
  })

  it('lists no offices, internal space, wayfinding or purposes still to be checked', () => {
    for (const type of ['Office Accommodation', 'Non Usable Area', 'Lab-Circulation spaces', 'Void', 'Elevator', 'Stairs', 'Information Serv', 'Emergency', 'Accommodation Reception', 'A new type'])
      expect(classifyRoom(source(type, ['Learning spaces']), 3)).toBeNull()
  })

  it('lists only published records', () => {
    expect(classifyRoom(source('Teaching spaces'), 1)).toBeNull()
  })

  it('makes a General Facility a destination only when the source files it under a shop or food and it has a real name', () => {
    expect(classifyRoom(source('General Facility', ['Food and Drink'], 'Noodle Bar'), 3)).toEqual({ subtype: 'food', groups: ['food'] })
    expect(classifyRoom(source('General Facility', ['Shopping'], 'General Facility'), 3)).toBeNull()
    expect(classifyRoom(source('General Facility', [], 'Common Room'), 3)).toBeNull()
  })

  it('holds records whose name and category disagree with their type until checked', () => {
    expect(classifyRoom(source('Study spaces', [], 'Level 2 Lobby'), 3)).toBeNull()
    expect(classifyRoom(source('Student hubs', [], 'Study Area'), 3)).toBeNull()
    expect(classifyRoom(source('Gyms', ['Toilets and Showers'], 'Female Toilet'), 3)).toBeNull()
  })

  it('never picks a subtype from words in a name', () => {
    expect(classifyRoom(source('Teaching spaces', [], 'Case Study Room'), 3)).toEqual({ subtype: 'teaching', groups: ['learning'] })
  })
})
