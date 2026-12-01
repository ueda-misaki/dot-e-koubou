import type { Pixels, Size } from './project'

export const palette = [
  '#211b31', '#3a3050', '#605475', '#8b809f', '#b7adc8', '#dfd6ec', '#f7e9d8', '#fff8ee',
  '#5a294c', '#963c61', '#dc5375', '#ff788e', '#ffa6b6', '#ffbfab', '#f58262', '#bc4c48',
  '#653d36', '#a96a48', '#dc9a5c', '#ffd078', '#ffeaa6', '#b9d977', '#75b96e', '#45865e',
  '#295954', '#459695', '#68d4c1', '#a9e9ec', '#659edf', '#5267b1', '#765fc5', '#b38cf4',
]

const inks: Record<string, string> = {
  o: '#33263f', p: '#ff9eac', r: '#d95179', l: '#ffd3d7', y: '#ffd078',
  w: '#fff5df', n: '#dfa15d', b: '#9f6147', s: '#6bd4c3', t: '#3b8e93',
  v: '#b38cf4', d: '#7155a4', f: '#f17d61', g: '#82bf76', h: '#478564',
}

export interface Artwork {
  name: string
  english: string
  rows: string[]
  backdrop: string
}

export const templates: Artwork[] = [
  { name: 'ハート', english: 'Heart', backdrop: '#462942', rows: [
    '.ooo..ooo.', 'opppoopppo', 'oplppppppo', 'opppppppro', '.opppppro.', '..opppro..', '...opro...', '....oo....',
  ] },
  { name: '星', english: 'Star', backdrop: '#45394a', rows: [
    '.....o.....', '....oyo....', '....oyo....', '.oooyyyooo.', 'oyywyyyyyyo', '.oyyyyyyyo.', '..oyyyyyo..', '..oyyoyyo..', '..oyo.oyo..', '..oo...oo..',
  ] },
  { name: 'ねこ', english: 'Cat', backdrop: '#3c304f', rows: [
    '.oo......oo.', '.ono....ono.', '.olnoooonlo.', '.onnnnnnnno.', 'onnnnnnnnnno', 'ononwwnonnno', 'onpnwrwnpnno', 'onwwwwwwwwno', '.onnnnnnnno.', '..oooooooo..',
  ] },
  { name: 'せんべい', english: 'Senbei', backdrop: '#49352f', rows: [
    '...oooo...', '..onnnno..', '.onyynbno.', 'onyynnnbno', 'onnbnnnnbo', 'onynnbnnbo', 'onnnnnbnbo', '.onbnbbbo.', '..onbbbo..', '...oooo...',
  ] },
  { name: 'ロケット', english: 'Rocket', backdrop: '#303753', rows: [
    '.....o.....', '....oro....', '...orrro...', '...owwwo...', '..owsswwo..', '..owttwwo..', '..owwwwwo..', '.orowwworo.', 'or.ooooo.ro', 'oo..oyo..oo', '...ofyyfo...', '....oyo....', '.....o.....',
  ] },
  { name: 'かえる', english: 'Frog', backdrop: '#344644', rows: [
    '..ooo..ooo..', '.ogwgoogwgo.', '.ogoggggogo.',
    '.oggggggggo.', 'ogpggggggpgo', 'oggyooooyggo', 'ohgyyyyyygho',
    '.ohggggggho.', 'oohhoooohhoo', '.ooo....ooo.',
  ] },
  { name: 'きのこの家', english: 'Mushroom House', backdrop: '#3c304f', rows: [
    '.....oooo.....', '...ooffrroo...', '..ofwwffrroo..', '.offwwrrwwrro.',
    '.offrrrrwwrro.', 'ofrrrwrrrrrrro', 'orrrwwrrrffrro', '.oooooooooooo.',
    '...owwwoowo...', '...owsooowo...', '...owwobowo...',
    '...owwobowo...', '..gownonowog..', '.ggoooooooogg.',
    '..hhh....hhh..',
  ] },
  { name: 'ゲームパッド', english: 'Game Controller', backdrop: '#343450', rows: [
    '..oooooooooo..', '.ovvvvvvvvvvo.', 'ovvovvvvvvpvvo', 'ovooovvvsvvyvo',
    'ovvovoddovfvvo', 'odvvddddvvvvdo', 'odddoooooodddo',
    '.oddo....oddo.', '..oo......oo..',
  ] },
]

export const gallery: Artwork[] = [
  { name: 'おばけ', english: 'Little Ghost', backdrop: '#463655', rows: [
    '.........y..........', '...y.............v..', '.........o..........', '.......oovoo........', '......ovvvvvvo......', '.....ovvvvvvvo.....', '.....ovvvvvvvo.....', '....ovwovvowvvo....', '..y.ovpvovvpvvo.y..', '....ovvvvvvvvvo....', '....ovvvvvvvvvo....', '....ovvvdvvdvvo....', '....ovodoodovoo....', '.....oo....oo......', '..v.............y..',
  ] },
  { name: 'きのこ', english: 'Forest Mushroom', backdrop: '#344644', rows: [
    '.....ooooo.....', '...oorrrrrroo...', '..orrwrrwwrro..', '.orwwrrrrwwrro.', '.orwrrrrrrrrro.', 'orrfrwwrrfrrrro', 'offffwwfffffffo', '.ooobbbbbbooo..', '....owwwwo.....', '....ownwwo.....', '..g.owwwwo.g...', '.ggg.oooo.ggg..', '..hhh....hhh...',
  ] },
  { name: '夜の山', english: 'Moonlit Peaks', backdrop: '#343450', rows: [
    '......y...........w..', '.....yy....w.........', '.....yyy.............', '......yyy.......o....', '..........o....oso...', '..o......owo..ossto..', '.odo....owswoossttto.', 'oddvo..owwsttosstttto', 'odddvoosstttootttttto', 'oddddoottttttttttttto', 'ooooooooooooooooooooo',
  ] },
]

export function artworkPixels(art: Artwork, size: Size): Pixels {
  const pixels: Pixels = Array(size * size).fill(null)
  const width = Math.max(...art.rows.map(row => row.length))
  const scale = Math.max(1, Math.min(Math.floor(size / (width + 6)), Math.floor(size / (art.rows.length + 6))))
  const left = Math.floor((size - width * scale) / 2)
  const top = Math.floor((size - art.rows.length * scale) / 2)
  art.rows.forEach((row, y) => {
    Array.from(row).forEach((symbol, x) => {
      if (!inks[symbol]) return
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = left + x * scale + dx
          const py = top + y * scale + dy
          if (px >= 0 && px < size && py >= 0 && py < size) pixels[py * size + px] = inks[symbol]
        }
      }
    })
  })
  return pixels
}
