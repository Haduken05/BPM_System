import type { IconName } from '../components/ui/Icon'

// the icon of a veggie, picked from the words in its name.
// The first line that matches wins, so put the special names first.
// Anything not here gets a leaf. To add one: add the words to a line (or a new line).
const ICON_WORDS: [RegExp, IconName][] = [
  [/mango/, 'mango'],
  [/avocado/, 'avocado'],
  [/banana|saging/, 'banana'],
  [/cherry|berry/, 'cherry'],
  [/grape/, 'grape'],
  [/calamansi|lemon|lime|orange|dalandan|pomelo|citrus/, 'citrus'],
  [/broccoli|cauliflower/, 'broccoli'],
  [/sprout|togue|malunggay/, 'sprout'], // before "bean" (bean sprouts)
  [/bean|sitaw|batao|munggo|peas?\b/, 'bean'],
  [/peanut|mani\b|cashew|nut\b/, 'nut'],
  [/pechay|bok|kangkong|lettuce|spinach|mustasa|mustard|cabbage|repolyo|kale|saluyot|alugbati|talbos|greens?\b/, 'leafy-green'],
  [/salad/, 'salad'],
  [/carrot|radish|sweet potato|camote|potato|turnip|beet|singkamas/, 'carrot'],
  [/apple|tomato|papaya|guava|fruit/, 'apple'],
  [/corn|mais|rice|wheat/, 'wheat'],
]

export function veggieIcon(name: string): IconName {
  const n = name.toLowerCase()
  const found = ICON_WORDS.find(([words]) => words.test(n))
  return found ? found[1] : 'leaf'
}
