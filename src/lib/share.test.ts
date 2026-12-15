import { describe, expect, it } from 'vitest'
import { findUrl, linkLabel, looseName, orderLinkFrom, parseShared, platformFromUrl, restaurantFromText, restaurantFromUrl } from './share'

describe('order links', () => {
  it('knows the delivery apps', () => {
    expect(platformFromUrl('https://wolt.com/pl/pol/poznan/restaurant/burger-house')).toBe('Wolt')
    expect(platformFromUrl('https://www.ubereats.com/pl/store/burger-house/abc')).toBe('Uber Eats')
    expect(platformFromUrl('https://www.pyszne.pl/menu/burger-house')).toBe('Just Eat')
    expect(platformFromUrl('https://glovoapp.com/pl/pl/poznan/burger-house/')).toBe('Glovo')
    expect(platformFromUrl('https://burgerhouse.pl/menu')).toBeNull()
    expect(linkLabel('https://www.burgerhouse.pl/menu')).toBe('burgerhouse.pl')
  })

  it('takes a link out of a pasted message', () => {
    expect(findUrl('Check out Burger House on Wolt! https://wolt.com/x/restaurant/burger-house.')).toBe(
      'https://wolt.com/x/restaurant/burger-house',
    )
    expect(orderLinkFrom('wolt.com/pl/restaurant/burger-house')).toBe('https://wolt.com/pl/restaurant/burger-house')
    expect(orderLinkFrom('not a link')).toBeNull()
  })

  it('guesses the restaurant from a link', () => {
    expect(restaurantFromUrl('https://wolt.com/pl/pol/poznan/restaurant/homemade-by-piotrek')).toBe('Homemade By Piotrek')
    expect(restaurantFromUrl('https://www.ubereats.com/pl/store/sushi-kushi/7cbe3b5c-8f0a-4a8e')).toBe('Sushi Kushi')
    expect(restaurantFromUrl('https://wolt.com/pl/discovery')).toBeNull()
  })

  it('guesses the restaurant from a title or message', () => {
    expect(restaurantFromText('Burger House | Wolt | Delivery | Poznań')).toBe('Burger House')
    expect(restaurantFromText('Check out Burger House on Wolt! https://wolt.com/x')).toBe('Burger House')
    expect(restaurantFromText('Zamów z Pizzeria Gięty na Pyszne.pl')).toBe('Pizzeria Gięty')
    expect(restaurantFromText('Wolt')).toBeNull()
  })

  it('turns a share into a draft order', () => {
    expect(
      parseShared({ title: 'Burger House | Wolt', text: 'https://wolt.com/pl/pol/poznan/restaurant/burger-house' }),
    ).toEqual({ restaurant: 'Burger House', platform: 'Wolt', orderUrl: 'https://wolt.com/pl/pol/poznan/restaurant/burger-house' })
    expect(parseShared({ text: 'https://www.ubereats.com/pl/store/sushi-kushi/abc' })).toMatchObject({
      restaurant: 'Sushi Kushi',
      platform: 'Uber Eats',
    })
  })

  it('matches restaurant names loosely', () => {
    expect(looseName('Pizzeria Gięty!')).toBe(looseName('pizzeria giety'))
  })
})
