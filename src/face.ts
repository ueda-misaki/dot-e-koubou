import { blank } from './project'

const bases = [
  [
    '......oooooooo......', '....ooSSSSSSSSoo....', '...oSSSSSSSSSSSSo...',
    '..oSSSSSSSSSSSSSSo..', '.oSSSSSSSSSSSSSSSSo.', '.oSSSSSSSSSSSSSSSSo.',
    'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo',
    'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo',
    '.oSSSSSSSSSSSSSSSSo.', '.oSSSSSSSSSSSSSSSSo.', '..oSSSSSSSSSSSSSSo..',
    '...ooSSSSSSSSSSoo...', '.....oooooooooo.....',
  ],
  [
    '....oooooooooooo....', '..ooSSSSSSSSSSSSoo..', '.oSSSSSSSSSSSSSSSSo.',
    'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo',
    'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo', 'oSSSSSSSSSSSSSSSSSSo',
    'oSSSSSSSSSSSSSSSSSSo', '.oSSSSSSSSSSSSSSSSo.', '.oSSSSSSSSSSSSSSSSo.',
    '..oSSSSSSSSSSSSSSo..', '...oSSSSSSSSSSSSo...', '....oSSSSSSSSSSo....',
    '.....ooSSSSSSoo.....', '.......oooooo.......',
  ],
]

const eyes = [
  ['.oo.', 'owoo', 'oooo', '.oo.'],
  ['.o..', 'ooo.', 'o.o.'],
  ['.oo.', 'oowo', 'oooo', 'oooo', '.oo.'],
  ['....', 'o..o', '.oo.'],
]
const mouths = [
  ['o...o', '.ooo.'],
  ['.ooo.', 'orrro', '.ooo.'],
  ['.oo..', 'o..o.', '.oo..'],
  ['.....', '.ooo.', '.....'],
]
const hair = [
  [
    '.......oooooooo.......', '.....ooHHHHHHHHoo.....', '...ooHHhhHHHHHHHHoo...',
    '..oHHhhHHHHHHHHHHHHo..', '.oHHHHHHHHHHHHHHHHHHo.', '.oHHHHHHHHHHHHHHHHHHo.',
    'oHHHHHHHHHHHHHHHHHHHHo', 'oHHHHHHHHHHHHHHHHHHHHo', 'oHHHooooHHHHHooooHHHHo',
    'oHHHo...ooooo....oHHHo', 'oHHo..............oHHo', 'oHo................oHo',
    'oo..................oo',
  ],
  [
    '.........oooooo.......', '......oooHHHHHHoo.....', '....ooHhhHHHHHHHHoo...',
    '...oHhhHHHHHHHHHHHHo..', '..oHHHHHHHHHHHHHHHHHo.', '.oHHHHHHHHHHHHHHHHHHHo',
    '.oHHHHHHHHHHHHHHHHHHHo', 'oHHHHHHHHHHHHHoHHHHHHo', 'oHHHHHHHHHHHoo.oHHHHHo',
    'oHHHHHHHHHoo....oHHHHo', 'oHHHHHHHoo.......oHHHo', 'oHHHHooo..........oHHo',
    'oHHoo..............oHo', 'ooo.................oo',
  ],
  [
    '.ooo..............ooo.', 'oHHHo............oHHHo', 'oHhHo...oooooo...oHhHo',
    'oHHHo.ooHHHHHHoo.oHHHo', '.oooooHHHHHHHHHHooooo.', '..oHHHHHhhHHHHHHHHHo..',
    '.oHHHHHHHHHHHHHHHHHHo.', 'oHHHHHHHHHHHHHHHHHHHHo', 'oHHHHHHHHHHHHHHHHHHHHo',
    'oHHHHHHHHHooHHHHHHHHHo', 'oHHooooooo..oooooooHHo', 'ooo................ooo',
  ],
  [
    '.......oooooooo.......', '.....ooHHHHHHHHoo.....', '...ooHHHHhhHHHHHHoo...',
    '..oHHHHhhHHHHHHHHHHo..', '.oHHHHHHHHHHHHHHHHHHo.', 'oHHHHHHHHHHHHHHHHHHHHo',
    'oHHHHHHHHooHHHHHHHHHHo', 'oHHHHHHoo..ooHHHHHHHHo', 'oHHHHoo......ooHHHHHHo',
    'oHHoo..........ooHHHHo', 'oHHo.............oHHHo', 'oHHo..............oHHo',
    'oHHo..............oHHo', 'oHHo..............oHHo', 'oHHo..............oHHo',
    'oHHo..............oHHo', 'ooo................ooo',
  ],
]
const accessories = [
  [],
  ['..g..', '..w..', 'ggwgg', '.ggg.', '.g.g.'],
  ['rr....rr', 'rpr..rpr', 'rppwwppr', 'rpr..rpr', 'rr....rr'],
]

const skinTones = ['#ffdbb5', '#e8b18d', '#ad7055', '#805041']
const hairTones = [
  ['#765045', '#a96a48'], ['#b03060', '#d98a9e'], ['#715b92', '#a79bc4'], ['#54704c', '#9caf88'],
]

export const faceOptions = {
  shape: ['輪郭', 'まる顔', 'たまご顔'],
  skin: ['肌色', 'こむぎ', 'あんず', 'キャラメル', 'ココア'],
  eyes: ['目', 'ぱっちり', 'にっこり', 'きらきら', 'とろん'],
  mouth: ['口', 'にこっ', 'わあっ', 'ほよっ', 'すまし顔'],
  hair: ['髪型', 'ぱっつん', 'ななめ前髪', 'おだんご', 'ロング'],
  hairColor: ['髪色', '栗色', '花色', 'すみれ', '若草'],
  accessory: ['飾り', 'なし', '星煎餅ピン', '花色リボン'],
}
export type Face = Record<keyof typeof faceOptions, number>

export function facePixels(face: Face) {
  const pixels = blank(32)
  const [hairColor, highlight] = hairTones[face.hairColor]
  const inks: Record<string, string> = {
    o: '#3a2f2a', S: skinTones[face.skin], H: hairColor, h: highlight,
    w: '#fffaf0', g: '#d9a441', p: '#d98a9e', r: '#b03060',
  }
  function layer(rows: string[], left: number, top: number, flip = false) {
    rows.forEach((row, y) => [...row].forEach((symbol, x) => {
      if (inks[symbol]) pixels[(top + y) * 32 + left + (flip ? row.length - 1 - x : x)] = inks[symbol]
    }))
  }
  layer(bases[face.shape], 6, 10)
  layer(hair[face.hair], 5, 4)
  layer(eyes[face.eyes], 10, 17)
  layer(eyes[face.eyes], 18, 17, true)
  layer(['pp.....pp', 'p.......p'], 11, 22)
  layer(mouths[face.mouth], 13, 22)
  layer(accessories[face.accessory], 20, 8)
  return pixels
}
