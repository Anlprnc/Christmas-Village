export interface Drink {
  id: string
  name: string
  note: string
  description: string
  price: string
  cup: string
}

export const MENU: Drink[] = [
  {
    id: 'classic',
    name: 'The Kerzenlicht Classic',
    note: 'Dark · 70% cacao',
    description: 'Thick, slow-melted chocolate, whole milk and a pinch of sea salt. Served the way it was in 1891.',
    price: '4.20',
    cup: '#e9dcc4',
  },
  {
    id: 'orange',
    name: 'Spiced Orange Velvet',
    note: 'Milk · candied peel',
    description: 'Milk chocolate warmed with orange zest, clove and star anise, finished with a twist of candied peel.',
    price: '4.80',
    cup: '#702E32',
  },
  {
    id: 'gingerbread',
    name: 'Gingerbread Cloud',
    note: 'Milk · whipped cream',
    description: 'Ginger, cinnamon and molasses under a soft hill of cream and a crumbled gingerbread star.',
    price: '5.10',
    cup: '#14291F',
  },
  {
    id: 'white',
    name: 'Snowfall White',
    note: 'White · vanilla bean',
    description: 'Creamy white chocolate with Madagascan vanilla and a dusting of nutmeg, like fresh snow on the sill.',
    price: '4.60',
    cup: '#F4F1E9',
  },
  {
    id: 'chilli',
    name: 'Ember & Cocoa',
    note: 'Dark · a whisper of chilli',
    description: 'Bittersweet chocolate with cinnamon and a slow ember of chilli. For the coldest nights.',
    price: '4.90',
    cup: '#49372C',
  },
  {
    id: 'hazel',
    name: 'Hazelnut Hearth',
    note: 'Milk · toasted hazelnut',
    description: 'Roasted hazelnut praline melted into milk chocolate, served with a little almond biscuit.',
    price: '5.20',
    cup: '#D6AD69',
  },
]

export const SEASONAL_NOTES = [
  'Stay as long as you like. The fire doesn’t mind, and neither do we.',
  'Somebody left this table warm for you. Pass the kindness on.',
  'The best gifts are the hours we give each other. This one is on the house.',
]
